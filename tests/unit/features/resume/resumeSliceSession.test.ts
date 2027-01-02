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
  ResumeListData,
  ResumeRules,
} from '../../../../src/features/resume/types/resume.types';
import type { ApiResponse } from '../../../../src/types/api.types';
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

function makeResume(id: string, fileName: string, isCurrent = true): ResumeItem {
  return {
    id,
    fileName,
    fileSize: 1024,
    mimeType: 'application/pdf',
    isCurrent,
    scanStatus: 'CLEAN',
    uploadedAt: '2027-01-01T10:00:00.000Z',
  };
}

function makeListResponse(resumes: ResumeItem[]): ApiResponse<ResumeListData> {
  return {
    success: true,
    message: 'ok',
    data: {
      resumes,
      currentResume: resumes.find((item) => item.isCurrent) ?? null,
      totalCount: resumes.length,
      maxResumesPerUser: 5,
    },
  };
}

function makeSessionPayload(key: 'a' | 'b') {
  return {
    accessToken: `token-${key}`,
    user: {
      id: `user-${key}`,
      name: `User ${key.toUpperCase()}`,
      email: `${key}@example.test`,
      role: 'CANDIDATE' as const,
      status: 'ACTIVE' as const,
    },
  };
}

function createStore() {
  return configureStore({ reducer: rootReducer });
}

function signInAs(store: ReturnType<typeof createStore>, key: 'a' | 'b') {
  store.dispatch(sessionRestored(makeSessionPayload(key)));
}

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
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
    const deferred = createDeferred<ApiResponse<ResumeListData>>();
    mockedService.listResumes.mockImplementationOnce(() => deferred.promise);

    const store = createStore();
    signInAs(store, 'a');

    const pending = store.dispatch(fetchResumesThunk());
    expect(store.getState().resume.loading).toBe(true);

    store.dispatch(logout());
    expect(store.getState().resume.resumes).toEqual([]);
    expect(store.getState().resume.sessionVersion).toBe(1);

    deferred.resolve(makeListResponse([makeResume('res-a', 'user-a-cv.pdf')]));
    await pending;

    expect(store.getState().resume.resumes).toEqual([]);
    expect(store.getState().resume.currentResume).toBeNull();
    expect(store.getState().resume.loading).toBe(false);
  });

  it('does not leak User A resumes into User B state when switching accounts mid-request', async () => {
    const deferredA = createDeferred<ApiResponse<ResumeListData>>();
    const resumeA = makeResume('res-a', 'secret-a.pdf');
    const resumeB = makeResume('res-b', 'user-b.pdf');

    mockedService.listResumes
      .mockImplementationOnce(() => deferredA.promise)
      .mockResolvedValueOnce(makeListResponse([resumeB]));

    const store = createStore();
    signInAs(store, 'a');
    const pendingA = store.dispatch(fetchResumesThunk());

    store.dispatch(logout());
    signInAs(store, 'b');
    await store.dispatch(fetchResumesThunk());

    deferredA.resolve(makeListResponse([resumeA]));
    await pendingA;

    expect(store.getState().resume.ownerId).toBe('user-b');
    expect(store.getState().resume.resumes).toEqual([resumeB]);
    expect(store.getState().resume.currentResume).toEqual(resumeB);
  });

  it('ignores a stale upload response and a stale 401 error from a previous session', async () => {
    const deferredUploadA = createDeferred<ApiResponse<{ resume: ResumeItem }>>();
    mockedService.uploadResume.mockImplementationOnce(() => deferredUploadA.promise);

    const store = createStore();
    signInAs(store, 'a');

    const pendingUpload = store.dispatch(
      uploadResumeThunk(new File(['%PDF-1.4'], 'cv.pdf', { type: 'application/pdf' })),
    );

    store.dispatch(logout());
    signInAs(store, 'b');

    deferredUploadA.reject({
      status: 401,
      kind: 'HTTP',
      message: 'Unauthorized',
      isCancelled: false,
    });
    await pendingUpload;

    expect(store.getState().auth.isAuthenticated).toBe(true);
    expect(store.getState().auth.user?.id).toBe('user-b');
    expect(store.getState().resume.error).toBeNull();
  });

  it('resets resume state if refreshSessionThunk resolves for a different user', async () => {
    const resumeA = makeResume('res-a', 'a.pdf');
    mockedService.listResumes.mockResolvedValueOnce(makeListResponse([resumeA]));

    const store = createStore();
    signInAs(store, 'a');
    await store.dispatch(fetchResumesThunk());
    expect(store.getState().resume.resumes).toEqual([resumeA]);

    store.dispatch({
      type: refreshSessionThunk.fulfilled.type,
      payload: makeSessionPayload('b'),
    });

    expect(store.getState().resume.resumes).toEqual([]);
    expect(store.getState().resume.currentResume).toBeNull();
    expect(store.getState().resume.ownerId).toBeNull();
    expect(store.getState().resume.sessionVersion).toBe(1);
  });

  it('prevents overlapping mutation thunks from running concurrently', async () => {
    const deferredFirst = createDeferred<ApiResponse<{ resume: ResumeItem }>>();
    const resumeA = makeResume('res-a', 'a.pdf');
    const resumeB = makeResume('res-b', 'b.pdf', false);

    mockedService.listResumes.mockResolvedValueOnce(
      makeListResponse([resumeA, resumeB]),
    );
    mockedService.activateResume.mockImplementationOnce(() => deferredFirst.promise);

    const store = createStore();
    signInAs(store, 'a');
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

    deferredFirst.resolve({
      success: true,
      message: 'ok',
      data: { resume: { ...resumeB, isCurrent: true } },
    });
    await firstActivation;

    expect(store.getState().resume.activatingId).toBeNull();
    expect(store.getState().resume.currentResume?.id).toBe('res-b');
  });

  it('aborts downloadResumeThunk on session end and never triggers download after logout or user switch', async () => {
    const deferred = createDeferred<Blob>();
    let capturedSignal: AbortSignal | undefined;
    const resumeA = makeResume('res-a', 'secret-a.pdf');

    mockedService.downloadResume.mockImplementationOnce((_id, signal) => {
      capturedSignal = signal;
      return deferred.promise;
    });

    const store = createStore();
    signInAs(store, 'a');

    const pendingDownload = store.dispatch(downloadResumeThunk(resumeA));
    expect(store.getState().resume.downloadingId).toBe('res-a');
    expect(capturedSignal?.aborted).toBe(false);

    endSessionRequests();
    expect(capturedSignal?.aborted).toBe(true);
    store.dispatch(logout());
    signInAs(store, 'b');

    deferred.resolve(new Blob(['%PDF-1.7'], { type: 'application/pdf' }));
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
    signInAs(store, 'a');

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
    const deferred = createDeferred<ApiResponse<ResumeListData>>();
    mockedService.listResumes.mockImplementationOnce((signal) => {
      capturedSignal = signal;
      return deferred.promise;
    });

    const store = createStore();
    signInAs(store, 'a');

    const pending = store.dispatch(fetchResumesThunk());
    expect(capturedSignal?.aborted).toBe(false);

    endSessionRequests();
    expect(capturedSignal?.aborted).toBe(true);

    deferred.resolve(makeListResponse([makeResume('res-a', 'a.pdf')]));
    const result = await pending;

    expect(result.meta.requestStatus).toBe('rejected');
    expect(store.getState().resume.resumes).toEqual([]);
  });

  it('keeps the candidate logged in and shows the error when download returns 403', async () => {
    const resumeA = makeResume('res-a', 'infected.pdf');
    mockedService.downloadResume.mockRejectedValueOnce({
      status: 403,
      kind: 'HTTP',
      message: 'This resume is blocked for security reasons.',
      isCancelled: false,
    });

    const store = createStore();
    signInAs(store, 'a');

    const result = await store.dispatch(downloadResumeThunk(resumeA));

    expect(result.meta.requestStatus).toBe('rejected');
    expect(result.payload).toEqual({
      message: 'This resume is blocked for security reasons.',
      kind: 'request',
    });
    expect(store.getState().auth.isAuthenticated).toBe(true);
    expect(store.getState().auth.user?.id).toBe('user-a');
    expect(store.getState().resume.error).toBe(
      'This resume is blocked for security reasons.',
    );
    expect(store.getState().resume.downloadingId).toBeNull();
    expect(mockedTriggerDownload).not.toHaveBeenCalled();
  });

  it('logs the candidate out when an active-session request returns 401', async () => {
    const resumeA = makeResume('res-a', 'cv-a.pdf');
    mockedService.downloadResume.mockRejectedValueOnce({
      status: 401,
      kind: 'HTTP',
      message: 'Unauthorized',
      isCancelled: false,
    });

    const store = createStore();
    signInAs(store, 'a');

    const result = await store.dispatch(downloadResumeThunk(resumeA));

    expect(result.meta.requestStatus).toBe('rejected');
    expect(result.payload).toEqual({
      message: 'Unauthorized',
      kind: 'denied',
    });
    expect(store.getState().auth.isAuthenticated).toBe(false);
    expect(store.getState().auth.user).toBeNull();
    expect(mockedTriggerDownload).not.toHaveBeenCalled();
  });

  it('ignores a pending fetchResumesThunk that resolves after a successful mutation', async () => {
    const staleFetch = createDeferred<ApiResponse<ResumeListData>>();
    const activateDeferred = createDeferred<ApiResponse<{ resume: ResumeItem }>>();
    const resumeA = makeResume('res-a', 'a.pdf', true);
    const resumeB = makeResume('res-b', 'b.pdf', false);

    mockedService.listResumes.mockResolvedValueOnce(
      makeListResponse([resumeA, resumeB]),
    );
    mockedService.activateResume.mockImplementationOnce(
      () => activateDeferred.promise,
    );

    const store = createStore();
    signInAs(store, 'a');
    await store.dispatch(fetchResumesThunk());

    // Start mutation first, then simulate an out-of-order fetch starting before it resolves
    const pendingActivate = store.dispatch(activateResumeThunk('res-b'));
    mockedService.listResumes.mockImplementationOnce(() => staleFetch.promise);
    const pendingFetch = store.dispatch(fetchResumesThunk());

    activateDeferred.resolve({
      success: true,
      message: 'ok',
      data: { resume: { ...resumeB, isCurrent: true } },
    });
    await pendingActivate;
    expect(store.getState().resume.currentResume?.id).toBe('res-b');
    expect(store.getState().resume.loading).toBe(false);

    // Outdated fetch arrives later with old primary (res-a) — must be ignored
    staleFetch.resolve(makeListResponse([resumeA, resumeB]));
    await pendingFetch;

    expect(store.getState().resume.currentResume?.id).toBe('res-b');
    expect(
      store.getState().resume.resumes.find((item) => item.id === 'res-b')
        ?.isCurrent,
    ).toBe(true);
    expect(
      store.getState().resume.resumes.find((item) => item.id === 'res-a')
        ?.isCurrent,
    ).toBe(false);
  });

  it('ignores an older overlapping fetchResumesThunk response and keeps the latest fetch', async () => {
    const firstFetch = createDeferred<ApiResponse<ResumeListData>>();
    const secondFetch = createDeferred<ApiResponse<ResumeListData>>();
    const oldResume = makeResume('res-old', 'old.pdf');
    const latestResume = makeResume('res-new', 'new.pdf');

    mockedService.listResumes
      .mockImplementationOnce(() => firstFetch.promise)
      .mockImplementationOnce(() => secondFetch.promise);

    const store = createStore();
    signInAs(store, 'a');

    const firstPending = store.dispatch(fetchResumesThunk());
    const secondPending = store.dispatch(fetchResumesThunk());

    secondFetch.resolve(makeListResponse([latestResume]));
    await secondPending;
    expect(store.getState().resume.resumes).toEqual([latestResume]);

    firstFetch.resolve(makeListResponse([oldResume]));
    await firstPending;

    expect(store.getState().resume.resumes).toEqual([latestResume]);
    expect(store.getState().resume.loading).toBe(false);
  });

  it('blocks mutations while a resume list fetch is still loading', async () => {
    const pendingList = createDeferred<ApiResponse<ResumeListData>>();
    mockedService.listResumes.mockImplementationOnce(() => pendingList.promise);

    const store = createStore();
    signInAs(store, 'a');

    const fetchPromise = store.dispatch(fetchResumesThunk());
    expect(store.getState().resume.loading).toBe(true);

    const uploadResult = await store.dispatch(
      uploadResumeThunk(new File(['%PDF-1.4'], 'cv.pdf', { type: 'application/pdf' })),
    );
    const activateResult = await store.dispatch(activateResumeThunk('res-a'));

    expect(uploadResult.meta.requestStatus).toBe('rejected');
    expect(activateResult.meta.requestStatus).toBe('rejected');
    expect(mockedService.uploadResume).not.toHaveBeenCalled();
    expect(mockedService.activateResume).not.toHaveBeenCalled();

    pendingList.resolve(makeListResponse([makeResume('res-a', 'a.pdf')]));
    await fetchPromise;
    expect(store.getState().resume.loading).toBe(false);
  });

  it('upserts on uploadResumeThunk.fulfilled without creating duplicate IDs', async () => {
    const existing = makeResume('res-dup', 'old-name.pdf', true);
    const updatedFromUpload = makeResume('res-dup', 'new-name.pdf', true);

    mockedService.listResumes.mockResolvedValueOnce(
      makeListResponse([existing]),
    );
    mockedService.uploadResume.mockResolvedValueOnce({
      success: true,
      message: 'ok',
      data: { resume: updatedFromUpload },
    });

    const store = createStore();
    signInAs(store, 'a');
    await store.dispatch(fetchResumesThunk());

    await store.dispatch(
      uploadResumeThunk(
        new File(['%PDF-1.7'], 'new-name.pdf', { type: 'application/pdf' }),
      ),
    );

    expect(store.getState().resume.resumes).toEqual([updatedFromUpload]);
    expect(store.getState().resume.totalCount).toBe(1);
    expect(store.getState().resume.currentResume).toEqual(updatedFromUpload);
  });

  it('prevents concurrent downloadResumeThunk calls and preserves the active downloadingId', async () => {
    const firstDownload = createDeferred<Blob>();
    const resumeA = makeResume('res-a', 'a.pdf', true);
    const resumeB = makeResume('res-b', 'b.pdf', false);
    mockedService.downloadResume.mockImplementationOnce(
      () => firstDownload.promise,
    );

    const store = createStore();
    signInAs(store, 'a');

    const pendingFirst = store.dispatch(downloadResumeThunk(resumeA));
    expect(store.getState().resume.downloadingId).toBe('res-a');

    const secondResult = await store.dispatch(downloadResumeThunk(resumeB));
    expect(secondResult.meta.requestStatus).toBe('rejected');
    expect(mockedService.downloadResume).toHaveBeenCalledTimes(1);
    expect(store.getState().resume.downloadingId).toBe('res-a');

    firstDownload.resolve(new Blob(['%PDF-1.7'], { type: 'application/pdf' }));
    await pendingFirst;

    expect(store.getState().resume.downloadingId).toBeNull();
    expect(mockedTriggerDownload).toHaveBeenCalledTimes(1);
  });

  it('tracks fetchStatus transitions across idle, loading, failed, and success', async () => {
    const deferred = createDeferred<ApiResponse<ResumeListData>>();
    mockedService.listResumes
      .mockImplementationOnce(() => deferred.promise)
      .mockResolvedValueOnce(makeListResponse([]));

    const store = createStore();
    signInAs(store, 'a');
    expect(store.getState().resume.fetchStatus).toBe('idle');

    const failedFetch = store.dispatch(fetchResumesThunk());
    expect(store.getState().resume.fetchStatus).toBe('loading');

    deferred.reject(new Error('Network down'));
    await failedFetch;
    expect(store.getState().resume.fetchStatus).toBe('failed');

    await store.dispatch(fetchResumesThunk());
    expect(store.getState().resume.fetchStatus).toBe('success');
  });
});
