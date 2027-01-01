import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import {
  RecruiterJobsPage,
  type Job,
  type JobApiClient,
  type JobSummary,
} from '../../../../src/features/jobs';
import { ROUTES } from '../../../../src/router/routes';
import { render, screen, userEvent, waitFor } from '../../../test-utils';

const sampleJobs: JobSummary[] = [
  {
    id: '507f1f77bcf86cd799439011',
    title: 'Backend Engineer',
    status: 'DRAFT',
    createdAt: '2026-12-30T10:00:00.000Z',
    updatedAt: '2026-12-30T11:00:00.000Z',
  },
  {
    id: '507f1f77bcf86cd799439012',
    title: 'Frontend Engineer',
    status: 'PUBLISHED',
    createdAt: '2026-12-29T10:00:00.000Z',
    updatedAt: '2026-12-30T12:00:00.000Z',
  },
];

function createMockClient(overrides: Partial<JobApiClient> = {}): JobApiClient {
  const fullJob: Job = {
    id: sampleJobs[0].id,
    recruiterId: '11111111-1111-4111-8111-111111111111',
    status: 'PUBLISHED',
    title: 'Backend Engineer',
    description: 'Build APIs',
    responsibilities: ['Maintain APIs'],
    requiredSkills: ['TypeScript'],
    preferredSkills: [],
    educationalQualifications: [],
    createdAt: sampleJobs[0].createdAt,
    updatedAt: sampleJobs[0].updatedAt,
  };

  return {
    listJobs: vi.fn().mockResolvedValue({
      success: true,
      message: 'Jobs retrieved successfully',
      data: {
        jobs: sampleJobs,
        pagination: { page: 1, limit: 10, total: 2, totalPages: 1 },
      },
    }),
    getJobById: vi.fn().mockResolvedValue({
      success: true,
      message: 'ok',
      data: fullJob,
    }),
    createDraft: vi.fn().mockResolvedValue({
      success: true,
      message: 'created',
      data: fullJob,
    }),
    updateJob: vi.fn().mockResolvedValue({
      success: true,
      message: 'updated',
      data: fullJob,
    }),
    publishJob: vi.fn().mockResolvedValue({
      success: true,
      message: 'Job published successfully',
      data: fullJob,
    }),
    unpublishJob: vi.fn().mockResolvedValue({
      success: true,
      message: 'Job unpublished successfully',
      data: { ...fullJob, status: 'UNPUBLISHED' },
    }),
    closeJob: vi.fn().mockResolvedValue({
      success: true,
      message: 'Job closed successfully',
      data: { ...fullJob, status: 'CLOSED' },
    }),
    ...overrides,
  };
}

function renderJobsPage(client: JobApiClient) {
  const memoryRouter = createMemoryRouter(
    [
      { path: ROUTES.RECRUITER_JOBS, element: <RecruiterJobsPage client={client} /> },
      { path: ROUTES.RECRUITER_JOB_NEW, element: <div>New Job Page</div> },
      { path: ROUTES.RECRUITER_JOB_DETAILS, element: <div>Job Details Page</div> },
    ],
    { initialEntries: [ROUTES.RECRUITER_JOBS] },
  );

  return {
    user: userEvent.setup(),
    ...render(<RouterProvider router={memoryRouter} />),
  };
}

describe('RecruiterJobsPage', () => {
  it('renders job listings and supports status filtering', async () => {
    const client = createMockClient();
    const { user } = renderJobsPage(client);

    expect(await screen.findByText('Backend Engineer')).toBeInTheDocument();
    expect(screen.getByText('Frontend Engineer')).toBeInTheDocument();
    expect(screen.getByText('Draft')).toBeInTheDocument();
    expect(screen.getByText('Published')).toBeInTheDocument();

    await user.click(screen.getByRole('combobox', { name: /status/i }));
    await user.click(screen.getByRole('option', { name: 'Draft' }));

    await waitFor(() => {
      expect(client.listJobs).toHaveBeenLastCalledWith(
        expect.objectContaining({ status: 'DRAFT', page: 1 }),
        expect.any(AbortSignal),
      );
    });
  });

  it('requires confirmation before unpublishing and respects cancellation', async () => {
    const client = createMockClient();
    const { user } = renderJobsPage(client);

    expect(await screen.findByText('Frontend Engineer')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Unpublish' }));

    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(client.unpublishJob).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Unpublish' }));
    const dialog = screen.getByRole('alertdialog');
    const confirmBtn = dialog.querySelectorAll('button')[1];
    await user.click(confirmBtn);

    await waitFor(() => {
      expect(client.unpublishJob).toHaveBeenCalledWith(sampleJobs[1].id);
    });
    expect(
      await screen.findByText('Job unpublished successfully'),
    ).toBeInTheDocument();
  });

  it('surfaces missing-field validation errors when publishing an incomplete draft fails', async () => {
    const client = createMockClient({
      publishJob: vi.fn().mockRejectedValue({
        kind: 'HTTP_ERROR',
        message: 'Validation failed',
        status: 400,
        isCancelled: false,
        data: {
          success: false,
          message: 'Validation failed',
          error: {
            code: 'VALIDATION_ERROR',
            details: [
              { path: 'description', message: 'Supply a nonblank value' },
              { path: 'requiredSkills', message: 'Supply at least one nonblank entry' },
            ],
          },
        },
      }),
    });

    const { user } = renderJobsPage(client);
    expect(await screen.findByText('Backend Engineer')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Publish' }));

    expect(await screen.findByText('Validation failed')).toBeInTheDocument();
    expect(
      screen.getByText(/Job description: Supply a nonblank value/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Required skills: Supply at least one nonblank entry/i),
    ).toBeInTheDocument();
  });

  it('renders an actionable error state with retry', async () => {
    const listJobs = vi
      .fn()
      .mockRejectedValueOnce(new Error('Network down'))
      .mockResolvedValueOnce({
        success: true,
        message: 'ok',
        data: {
          jobs: sampleJobs,
          pagination: { page: 1, limit: 10, total: 2, totalPages: 1 },
        },
      });

    const client = createMockClient({ listJobs });
    const { user } = renderJobsPage(client);

    expect(await screen.findByText('Network down')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Backend Engineer')).toBeInTheDocument();
  });
});
