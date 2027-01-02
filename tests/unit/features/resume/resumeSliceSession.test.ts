import { configureStore } from '@reduxjs/toolkit';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { logout, sessionRestored } from '../../../../src/features/auth/store/authSlice';
import { refreshSessionThunk } from '../../../../src/features/auth/store/authThunk';
import { endSessionRequests } from '../../../../src/services/api/session';
import { resumeService } from '../../../../src/features/resume/services/resume.service';
import {
  activateResumeThunk,
  deleteResumeThunk,
  downloadResumeThunk,
  fetchResumesThunk,
  uploadResumeThunk,
} from '../../../../src/features/resume/store/resumeThunk';
import { triggerResumeFileDownload } from '../../../../src/features/resume/utils/downloadResumeFile';
import type {
  ResumeItem,
  ResumeRules,
} from '../../../../src/features/resume/types/resume.types';
import { rootReducer } from '../../../../src/store/rootReducer';

vi.mock('../../../../src/features/resume/utils/downloadResumeFile', () => ({
  triggerResumeFileDownload: vi.fn(),
}));

vi.mock('../../../../src/features/resume/services/resume.service', () => ({
  resumeService: {
    getRules: vi.fn(),
    listResumes: vi.fn(),
    uploadResume: vi.fn(),
    replaceResume: vi.fn(),
    activateResume: vi.fn(),
    deleteResume: vi.fn(),
    downloadResume: vi.fn(),
  },
}));

const mockedService = vi.mocked(resumeService);
const mockedTriggerDownload = vi.mocked(triggerResumeFileDownload);

const RULES: ResumeRules = {
  acceptedFormats: ['.pdf', '.docx'],
  acceptedMimeTypes: [
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ],
  maxSizeBytes: 5 * 1024 * 1024,
  maxResumesPerUser: 5,
};

function makeResume(id: string, fileName: string): ResumeItem {
  return {
    id,
    fileName,
    fileSize: 1024,
    mimeType: 'application/pdf',
    isCurrent: true,
    scanStatus: 'CLEAN',
    uploadedAt: '2027-01-01T10:00:00.000Z',
  };
}

function createStore() {
  return configureStore({ reducer: rootReducer });
}

describe('resumeSlice session-aware request tracking', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedService.getRules.mockResolvedValue({
      success: true,
      message: 'ok',
      data: { rules: RULES },
    });
  });

  it('ignores a pending fetchResumesThunk response that resolves after logout', async () => {
    let resolveFetch!: (value: unknown) => void;
    mockedService.listResumes.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveFetch = resolve as (value: unknown) => void;
        }),
    );

    const store = createStore();
    store.dispatch(
      sessionRestored({
        accessToken: 'token-a',
        user: {
          id: 'user-a',
          name: 'User A',
          email: 'a@example.test',
          role: 'CANDIDATE',
          status: 'ACTIVE',
        },
      }),
    );

    const pending = store.dispatch(fetchResumesThunk());
    expect(store.getState().resume.loading).toBe(true);

    // User A logs out while fetch is still pending
    store.dispatch(logout());
    expect(store.getState().resume.resumes).toEqual([]);
    expect(store.getState().resume.sessionVersion).toBe(1);

    // Stale response for User A arrives later
    resolveFetch({
      success: true,
      message: 'ok',
      data: {
        resumes: [makeResume('res-a', 'user-a-cv.pdf')],
        currentResume: makeResume('res-a', 'user-a-cv.pdf'),
        totalCount: 1,
        maxResumesPerUser: 5,
      },
    });
    await pending;

    expect(store.getState().resume.resumes).toEqual([]);
    expect(store.getState().resume.currentResume).toBeNull();
    expect(store.getState().resume.loading).toBe(false);
  });

  it('does not leak User A resumes into User B state when switching accounts mid-request', async () => {
    let resolveUserA!: (value: unknown) => void;
    const resumeA = makeResume('res-a', 'secret-a.pdf');
    const resumeB = makeResume('res-b', 'user-b.pdf');

    mockedService.listResumes
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveUserA = resolve as (value: unknown) => void;
          }),
      )
      .mockResolvedValueOnce({
        success: true,
        message: 'ok',
        data: {
          resumes: [resumeB],
          currentResume: resumeB,
          totalCount: 1,
          maxResumesPerUser: 5,
        },
      });

    const store = createStore();
    store.dispatch(
      sessionRestored({
        accessToken: 'token-a',
        user: {
          id: 'user-a',
          name: 'User A',
          email: 'a@example.test',
          role: 'CANDIDATE',
          status: 'ACTIVE',
        },
      }),
    );
    const pendingA = store.dispatch(fetchResumesThunk());

    // Switch to User B
    store.dispatch(logout());
    store.dispatch(
      sessionRestored({
        accessToken: 'token-b',
        user: {
          id: 'user-b',
          name: 'User B',
          email: 'b@example.test',
          role: 'CANDIDATE',
          status: 'ACTIVE',
        },
      }),
    );
    await store.dispatch(fetchResumesThunk());

    // Now User A's stale response arrives
    resolveUserA({
      success: true,
      message: 'ok',
      data: {
        resumes: [resumeA],
        currentResume: resumeA,
        totalCount: 1,
        maxResumesPerUser: 5,
      },
    });
    await pendingA;

    expect(store.getState().resume.ownerId).toBe('user-b');
    expect(store.getState().resume.resumes).toEqual([resumeB]);
    expect(store.getState().resume.currentResume).toEqual(resumeB);
  });

  it('ignores a stale upload response and a stale 401 error from a previous session', async () => {
    let rejectUploadA!: (reason?: unknown) => void;
    mockedService.uploadResume.mockImplementationOnce(
      () =>
        new Promise((_resolve, reject) => {
          rejectUploadA = reject;
        }),
    );

    const store = createStore();
    store.dispatch(
      sessionRestored({
        accessToken: 'token-a',
        user: {
          id: 'user-a',
          name: 'User A',
          email: 'a@example.test',
          role: 'CANDIDATE',
          status: 'ACTIVE',
        },
      }),
    );

    const pendingUpload = store.dispatch(
      uploadResumeThunk(new File(['%PDF-1.4'], 'cv.pdf', { type: 'application/pdf' })),
    );

    // Logout and sign in as User B
    store.dispatch(logout());
    store.dispatch(
      sessionRestored({
        accessToken: 'token-b',
        user: {
          id: 'user-b',
          name: 'User B',
          email: 'b@example.test',
          role: 'CANDIDATE',
          status: 'ACTIVE',
        },
      }),
    );

    // Delayed 401 from User A must NOT log User B out or show an error
    rejectUploadA({ status: 401, kind: 'HTTP', message: 'Unauthorized', isCancelled: false });
    await pendingUpload;

    expect(store.getState().auth.isAuthenticated).toBe(true);
    expect(store.getState().auth.user?.id).toBe('user-b');
    expect(store.getState().resume.error).toBeNull();
  });

  it('resets resume state if refreshSessionThunk resolves for a different user', async () => {
    const resumeA = makeResume('res-a', 'a.pdf');
    mockedService.listResumes.mockResolvedValueOnce({
      success: true,
      message: 'ok',
      data: {
        resumes: [resumeA],
        currentResume: resumeA,
        totalCount: 1,
        maxResumesPerUser: 5,
      },
    });

    const store = createStore();
    store.dispatch(
      sessionRestored({
        accessToken: 'token-a',
        user: {
          id: 'user-a',
          name: 'User A',
          email: 'a@example.test',
          role: 'CANDIDATE',
          status: 'ACTIVE',
        },
      }),
    );
    await store.dispatch(fetchResumesThunk());
    expect(store.getState().resume.resumes).toEqual([resumeA]);

    store.dispatch({
      type: refreshSessionThunk.fulfilled.type,
      payload: {
        accessToken: 'token-b',
        user: {
          id: 'user-b',
          name: 'User B',
          email: 'b@example.test',
          role: 'CANDIDATE',
          status: 'ACTIVE',
        },
      },
    });

    expect(store.getState().resume.resumes).toEqual([]);
    expect(store.getState().resume.currentResume).toBeNull();
    expect(store.getState().resume.ownerId).toBeNull();
    expect(store.getState().resume.sessionVersion).toBe(1);
  });

  it('prevents overlapping mutation thunks from running concurrently', async () => {
    let resolveFirst!: (value: {
      success: boolean;
      message: string;
      data: { resume: ResumeItem };
    }) => void;
    const resumeA = makeResume('res-a', 'a.pdf');
    const resumeB = { ...makeResume('res-b', 'b.pdf'), isCurrent: false };

    mockedService.listResumes.mockResolvedValueOnce({
      success: true,
      message: 'ok',
      data: {
        resumes: [resumeA, resumeB],
        currentResume: resumeA,
        totalCount: 2,
        maxResumesPerUser: 5,
      },
    });
    mockedService.activateResume.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveFirst = resolve;
        }),
    );

    const store = createStore();
    store.dispatch(
      sessionRestored({
        accessToken: 'token-a',
        user: {
          id: 'user-a',
          name: 'User A',
          email: 'a@example.test',
          role: 'CANDIDATE',
          status: 'ACTIVE',
        },
      }),
    );
    await store.dispatch(fetchResumesThunk());

    const firstActivation = store.dispatch(activateResumeThunk('res-b'));
    expect(store.getState().resume.activatingId).toBe('res-b');

    const secondActivation = await store.dispatch(activateResumeThunk('res-a'));
    const concurrentDelete = await store.dispatch(deleteResumeThunk('res-a'));

    expect(secondActivation.meta.requestStatus).toBe('rejected');
    expect(concurrentDelete.meta.requestStatus).toBe('rejected');
    expect(mockedService.activateResume).toHaveBeenCalledTimes(1);
    expect(mockedService.deleteResume).not.toHaveBeenCalled();
    expect(store.getState().resume.activatingId).toBe('res-b');
    expect(store.getState().resume.deletingId).toBeNull();

    resolveFirst({
      success: true,
      message: 'ok',
      data: { resume: { ...resumeB, isCurrent: true } },
    });
    await firstActivation;

    expect(store.getState().resume.activatingId).toBeNull();
    expect(store.getState().resume.currentResume?.id).toBe('res-b');
  });

  it('aborts downloadResumeThunk on session end and never triggers download after logout or user switch', async () => {
    let resolveDownload!: (value: Blob) => void;
    let capturedSignal: AbortSignal | undefined;
    const resumeA = makeResume('res-a', 'secret-a.pdf');

    mockedService.downloadResume.mockImplementationOnce((_id, signal) => {
      capturedSignal = signal;
      return new Promise((resolve) => {
        resolveDownload = resolve;
      });
    });

    const store = createStore();
    store.dispatch(
      sessionRestored({
        accessToken: 'token-a',
        user: {
          id: 'user-a',
          name: 'User A',
          email: 'a@example.test',
          role: 'CANDIDATE',
          status: 'ACTIVE',
        },
      }),
    );

    const pendingDownload = store.dispatch(downloadResumeThunk(resumeA));
    expect(store.getState().resume.downloadingId).toBe('res-a');
    expect(capturedSignal?.aborted).toBe(false);

    // Session ends (logout + request cancellation) and User B signs in
    endSessionRequests();
    expect(capturedSignal?.aborted).toBe(true);
    store.dispatch(logout());
    store.dispatch(
      sessionRestored({
        accessToken: 'token-b',
        user: {
          id: 'user-b',
          name: 'User B',
          email: 'b@example.test',
          role: 'CANDIDATE',
          status: 'ACTIVE',
        },
      }),
    );

    // Even if the stale network promise resolves afterward, no download fires
    resolveDownload(new Blob(['%PDF-1.7'], { type: 'application/pdf' }));
    const result = await pendingDownload;

    expect(result.meta.requestStatus).toBe('rejected');
    expect(mockedTriggerDownload).not.toHaveBeenCalled();
    expect(store.getState().resume.downloadingId).toBeNull();
    expect(store.getState().resume.error).toBeNull();
    expect(store.getState().auth.user?.id).toBe('user-b');
  });

  it('triggers file download and clears downloadingId when session remains active', async () => {
    const resumeA = makeResume('res-a', 'cv-a.pdf');
    const fileBlob = new Blob(['%PDF-1.7'], { type: 'application/pdf' });
    mockedService.downloadResume.mockResolvedValueOnce(fileBlob);

    const store = createStore();
    store.dispatch(
      sessionRestored({
        accessToken: 'token-a',
        user: {
          id: 'user-a',
          name: 'User A',
          email: 'a@example.test',
          role: 'CANDIDATE',
          status: 'ACTIVE',
        },
      }),
    );

    const result = await store.dispatch(downloadResumeThunk(resumeA));

    expect(result.meta.requestStatus).toBe('fulfilled');
    expect(mockedService.downloadResume).toHaveBeenCalledWith(
      'res-a',
      expect.any(AbortSignal),
    );
    expect(mockedTriggerDownload).toHaveBeenCalledWith(fileBlob, 'cv-a.pdf');
    expect(store.getState().resume.downloadingId).toBeNull();
  });

  it('aborts fetchResumesThunk request signal when endSessionRequests is called', async () => {
    let capturedSignal: AbortSignal | undefined;
    let resolveList!: (value: unknown) => void;
    mockedService.listResumes.mockImplementationOnce((signal) => {
      capturedSignal = signal;
      return new Promise((resolve) => {
        resolveList = resolve as (value: unknown) => void;
      });
    });

    const store = createStore();
    store.dispatch(
      sessionRestored({
        accessToken: 'token-a',
        user: {
          id: 'user-a',
          name: 'User A',
          email: 'a@example.test',
          role: 'CANDIDATE',
          status: 'ACTIVE',
        },
      }),
    );

    const pending = store.dispatch(fetchResumesThunk());
    expect(capturedSignal?.aborted).toBe(false);

    endSessionRequests();
    expect(capturedSignal?.aborted).toBe(true);

    resolveList({
      success: true,
      message: 'ok',
      data: {
        resumes: [makeResume('res-a', 'a.pdf')],
        currentResume: makeResume('res-a', 'a.pdf'),
        totalCount: 1,
        maxResumesPerUser: 5,
      },
    });
    const result = await pending;

    expect(result.meta.requestStatus).toBe('rejected');
    expect(store.getState().resume.resumes).toEqual([]);
  });
});
