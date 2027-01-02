import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resumeService } from '../../../../src/features/resume/services/resume.service';
import { ResumesPage } from '../../../../src/features/resume/pages/ResumesPage';
import type {
  ResumeItem,
  ResumeRules,
} from '../../../../src/features/resume/types/resume.types';
import {
  renderWithProviders,
  screen,
  userEvent,
  waitFor,
  within,
} from '../../../test-utils';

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

const RULES: ResumeRules = {
  acceptedFormats: ['.pdf', '.docx'],
  acceptedMimeTypes: [
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ],
  maxSizeBytes: 5 * 1024 * 1024,
  maxResumesPerUser: 5,
};

const SAMPLE_RESUMES: ResumeItem[] = [
  {
    id: 'res-1',
    fileName: 'Resume-1.pdf',
    fileSize: 2.4 * 1024 * 1024,
    mimeType: 'application/pdf',
    isCurrent: true,
    scanStatus: 'CLEAN',
    uploadedAt: '2026-12-28T10:00:00.000Z',
  },
  {
    id: 'res-2',
    fileName: 'Frontend-Developer-Resume.pdf',
    fileSize: 1.8 * 1024 * 1024,
    mimeType: 'application/pdf',
    isCurrent: false,
    scanStatus: 'PENDING',
    uploadedAt: '2026-12-20T10:00:00.000Z',
  },
  {
    id: 'res-3',
    fileName: 'Fullstack-Resume.pdf',
    fileSize: 2.1 * 1024 * 1024,
    mimeType: 'application/pdf',
    isCurrent: false,
    scanStatus: 'PENDING',
    uploadedAt: '2026-12-12T10:00:00.000Z',
  },
];

describe('ResumesPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedService.getRules.mockResolvedValue({
      success: true,
      message: 'ok',
      data: { rules: RULES },
    });
    mockedService.listResumes.mockResolvedValue({
      success: true,
      message: 'ok',
      data: {
        resumes: SAMPLE_RESUMES,
        currentResume: SAMPLE_RESUMES[0],
        totalCount: 3,
        maxResumesPerUser: 5,
      },
    });
  });

  it('displays accepted formats, size limit, count badge, and uploaded resumes', async () => {
    renderWithProviders(<ResumesPage />);

    expect(await screen.findByText('Resume-1.pdf')).toBeInTheDocument();
    expect(screen.getByText('Frontend-Developer-Resume.pdf')).toBeInTheDocument();
    expect(screen.getByText('Fullstack-Resume.pdf')).toBeInTheDocument();
    expect(screen.getByText('3 of 5 used')).toBeInTheDocument();
    expect(screen.getByText('Primary')).toBeInTheDocument();
    expect(screen.getByText('You can add 2 more resumes')).toBeInTheDocument();
    expect(screen.getAllByText(/PDF or DOCX/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/5 MB/i).length).toBeGreaterThan(0);
  });

  it('shows clear errors for empty, unsupported, and oversized files before uploading', async () => {
    const rawUser = userEvent.setup({ applyAccept: false });
    renderWithProviders(<ResumesPage />);
    await screen.findByText('Resume-1.pdf');

    await rawUser.click(screen.getByRole('button', { name: '+ Add resume' }));
    const fileInput = screen.getByLabelText(/browse files/i);

    // Empty file
    const emptyFile = new File([], 'empty.pdf', { type: 'application/pdf' });
    await rawUser.upload(fileInput, emptyFile);
    await rawUser.click(screen.getByRole('button', { name: 'Upload resume' }));
    expect(await screen.findByText(/selected file is empty/i)).toBeInTheDocument();
    expect(mockedService.uploadResume).not.toHaveBeenCalled();

    // Unsupported file
    const txtFile = new File(['hello'], 'notes.txt', { type: 'text/plain' });
    await rawUser.click(screen.getByRole('button', { name: 'Choose a different file' }));
    await rawUser.upload(fileInput, txtFile);
    await rawUser.click(screen.getByRole('button', { name: 'Upload resume' }));
    expect(await screen.findByText(/Unsupported format/i)).toBeInTheDocument();
    expect(mockedService.uploadResume).not.toHaveBeenCalled();

    // Oversized file (> 5 MB)
    const bigFile = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'huge.pdf', {
      type: 'application/pdf',
    });
    await rawUser.click(screen.getByRole('button', { name: 'Choose a different file' }));
    await rawUser.upload(fileInput, bigFile);
    await rawUser.click(screen.getByRole('button', { name: 'Upload resume' }));
    expect(await screen.findByText(/exceeds the 5 MB limit/i)).toBeInTheDocument();
    expect(mockedService.uploadResume).not.toHaveBeenCalled();
  });

  it('keeps previous primary resume when replacement fails', async () => {
    mockedService.replaceResume.mockRejectedValueOnce(
      new Error('Failed to replace resume. Your previous resume is still active.'),
    );

    const { user } = renderWithProviders(<ResumesPage />);
    await screen.findByText('Resume-1.pdf');

    const replaceButtons = screen.getAllByRole('button', { name: 'Replace' });
    await user.click(replaceButtons[0]);

    const fileInput = screen.getByLabelText(/browse files/i);
    const replacement = new File(['%PDF-1.7 test'], 'new-cv.pdf', {
      type: 'application/pdf',
    });
    await user.upload(fileInput, replacement);
    await user.click(screen.getByRole('button', { name: 'Replace resume' }));

    expect(
      await screen.findByText(/previous resume is still active/i),
    ).toBeInTheDocument();
    expect(screen.getByText('Resume-1.pdf')).toBeInTheDocument();
  });

  it('uploads a valid PDF and updates the list', async () => {
    const newItem: ResumeItem = {
      id: 'res-4',
      fileName: 'Latest-CV.pdf',
      fileSize: 1024 * 500,
      mimeType: 'application/pdf',
      isCurrent: true,
      scanStatus: 'PENDING',
      uploadedAt: '2026-12-31T10:00:00.000Z',
    };
    mockedService.uploadResume.mockResolvedValueOnce({
      success: true,
      message: 'ok',
      data: { resume: newItem },
    });

    const { user } = renderWithProviders(<ResumesPage />);
    await screen.findByText('Resume-1.pdf');

    await user.click(screen.getByRole('button', { name: '+ Add resume' }));
    const fileInput = screen.getByLabelText(/browse files/i);
    const validFile = new File(['%PDF-1.7 test'], 'Latest-CV.pdf', {
      type: 'application/pdf',
    });
    await user.upload(fileInput, validFile);
    await user.click(screen.getByRole('button', { name: 'Upload resume' }));

    await waitFor(() => {
      expect(screen.getByText('Latest-CV.pdf')).toBeInTheDocument();
    });
    expect(screen.getByText('4 of 5 used')).toBeInTheDocument();
    expect(screen.getByText('You can add 1 more resume')).toBeInTheDocument();
  });

  it('opens confirmation modal before deleting a resume', async () => {
    const remainingAfterDelete: ResumeItem[] = [
      { ...SAMPLE_RESUMES[1], isCurrent: true },
      SAMPLE_RESUMES[2],
    ];
    mockedService.deleteResume.mockResolvedValueOnce({
      success: true,
      message: 'deleted',
      data: null,
    });
    mockedService.listResumes
      .mockResolvedValueOnce({
        success: true,
        message: 'ok',
        data: {
          resumes: SAMPLE_RESUMES,
          currentResume: SAMPLE_RESUMES[0],
          totalCount: 3,
          maxResumesPerUser: 5,
        },
      })
      .mockResolvedValueOnce({
        success: true,
        message: 'ok',
        data: {
          resumes: remainingAfterDelete,
          currentResume: remainingAfterDelete[0],
          totalCount: 2,
          maxResumesPerUser: 5,
        },
      });

    const { user } = renderWithProviders(<ResumesPage />);
    await screen.findByText('Resume-1.pdf');

    const deleteButtons = screen.getAllByRole('button', { name: 'Delete' });
    await user.click(deleteButtons[0]);

    expect(screen.getByText('Delete resume?')).toBeInTheDocument();
    const dialog = screen.getByRole('alertdialog');
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));

    await waitFor(() => {
      expect(mockedService.deleteResume).toHaveBeenCalledWith('res-1', expect.any(AbortSignal));
    });
    expect(await screen.findByText('2 of 5 used')).toBeInTheDocument();
    expect(screen.getByText('Primary')).toBeInTheDocument();
  });

  it('disables Set primary and View actions for infected resumes', async () => {
    const infectedList: ResumeItem[] = [
      SAMPLE_RESUMES[0],
      { ...SAMPLE_RESUMES[1], scanStatus: 'INFECTED' },
    ];
    mockedService.listResumes.mockResolvedValueOnce({
      success: true,
      message: 'ok',
      data: {
        resumes: infectedList,
        currentResume: infectedList[0],
        totalCount: 2,
        maxResumesPerUser: 5,
      },
    });

    renderWithProviders(<ResumesPage />);
    await screen.findByText('Frontend-Developer-Resume.pdf');

    expect(screen.getByText('Blocked')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Set primary' })).toBeDisabled();
    const viewButtons = screen.getAllByRole('button', { name: 'View' });
    expect(viewButtons[1]).toBeDisabled();
  });

  it('disables all mutation controls across cards while a mutation is pending', async () => {
    let resolveActivate!: (value: {
      success: boolean;
      message: string;
      data: { resume: ResumeItem };
    }) => void;
    mockedService.activateResume.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveActivate = resolve;
        }),
    );

    const { user } = renderWithProviders(<ResumesPage />);
    await screen.findByText('Resume-1.pdf');

    const setPrimaryButtons = screen.getAllByRole('button', {
      name: 'Set primary',
    });
    await user.click(setPrimaryButtons[0]);

    expect(await screen.findByRole('button', { name: 'Setting…' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '+ Add resume' })).toBeDisabled();
    expect(
      screen.getByRole('button', { name: /You can add 2 more resumes/i }),
    ).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Set primary' })).toBeDisabled();
    screen.getAllByRole('button', { name: 'Replace' }).forEach((button) => {
      expect(button).toBeDisabled();
    });
    screen.getAllByRole('button', { name: 'Delete' }).forEach((button) => {
      expect(button).toBeDisabled();
    });
    expect(mockedService.activateResume).toHaveBeenCalledTimes(1);
    expect(mockedService.activateResume).toHaveBeenCalledWith(
      'res-2',
      expect.any(AbortSignal),
    );

    resolveActivate({
      success: true,
      message: 'ok',
      data: { resume: { ...SAMPLE_RESUMES[1], isCurrent: true } },
    });

    await waitFor(() => {
      expect(
        screen.queryByRole('button', { name: 'Setting…' }),
      ).not.toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: '+ Add resume' })).toBeEnabled();
    expect(
      screen.getByRole('button', { name: /You can add 2 more resumes/i }),
    ).toBeEnabled();
    screen.getAllByRole('button', { name: 'Replace' }).forEach((button) => {
      expect(button).toBeEnabled();
    });
    screen.getAllByRole('button', { name: 'Delete' }).forEach((button) => {
      expect(button).toBeEnabled();
    });

    const promotedCard = screen
      .getByText('Frontend-Developer-Resume.pdf')
      .closest('article');
    expect(promotedCard).not.toBeNull();
    expect(within(promotedCard!).getByText('Primary')).toBeInTheDocument();
  });

  it('disables all View buttons while a resume download is in progress', async () => {
    let resolveDownload!: (value: Blob) => void;
    mockedService.downloadResume.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveDownload = resolve;
        }),
    );

    const createObjectURL = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:mock-url');
    const revokeObjectURL = vi
      .spyOn(URL, 'revokeObjectURL')
      .mockImplementation(() => undefined);

    const { user } = renderWithProviders(<ResumesPage />);
    await screen.findByText('Resume-1.pdf');

    const viewButtons = screen.getAllByRole('button', { name: 'View' });
    await user.click(viewButtons[0]);

    expect(await screen.findByRole('button', { name: 'Opening…' })).toBeDisabled();
    screen.getAllByRole('button', { name: 'View' }).forEach((button) => {
      expect(button).toBeDisabled();
    });
    expect(mockedService.downloadResume).toHaveBeenCalledTimes(1);

    resolveDownload(new Blob(['%PDF-1.7'], { type: 'application/pdf' }));

    await waitFor(() => {
      expect(
        screen.queryByRole('button', { name: 'Opening…' }),
      ).not.toBeInTheDocument();
    });
    screen.getAllByRole('button', { name: 'View' }).forEach((button) => {
      expect(button).toBeEnabled();
    });

    createObjectURL.mockRestore();
    revokeObjectURL.mockRestore();
  });

  it('shows an error state with Retry instead of empty state when initial fetch fails', async () => {
    mockedService.listResumes
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce({
        success: true,
        message: 'ok',
        data: {
          resumes: SAMPLE_RESUMES,
          currentResume: SAMPLE_RESUMES[0],
          totalCount: 3,
          maxResumesPerUser: 5,
        },
      });

    const { user } = renderWithProviders(<ResumesPage />);

    expect(
      await screen.findByText('Unable to load your resumes'),
    ).toBeInTheDocument();
    expect(screen.getByText('Network error')).toBeInTheDocument();
    expect(screen.queryByText('No resumes uploaded yet')).not.toBeInTheDocument();
    expect(screen.queryByText(/0 of 5 used/i)).not.toBeInTheDocument();
    expect(
      screen.queryByText(/You can add 5 more resumes/i),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: '+ Add resume' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Resume-1.pdf')).toBeInTheDocument();
    expect(screen.getByText('3 of 5 used')).toBeInTheDocument();
  });
});
