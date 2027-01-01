import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import {
  RecruiterJobEditorPage,
  type Job,
  type JobApiClient,
} from '../../../../src/features/jobs';
import { ROUTES } from '../../../../src/router/routes';
import { render, screen, userEvent, waitFor } from '../../../test-utils';

const baseDraft: Job = {
  id: '507f1f77bcf86cd799439011',
  recruiterId: '11111111-1111-4111-8111-111111111111',
  status: 'DRAFT',
  title: 'Backend Engineer',
  description: 'Build reliable APIs',
  responsibilities: ['Maintain services'],
  requiredSkills: ['TypeScript'],
  preferredSkills: ['Docker'],
  minExperience: 2,
  maxExperience: 5,
  educationalQualifications: ['B.Sc. Computer Science'],
  createdAt: '2026-12-30T10:00:00.000Z',
  updatedAt: '2026-12-30T10:00:00.000Z',
};

function createMockClient(overrides: Partial<JobApiClient> = {}): JobApiClient {
  return {
    listJobs: vi.fn(),
    getJobById: vi.fn().mockResolvedValue({
      success: true,
      message: 'ok',
      data: baseDraft,
    }),
    createDraft: vi.fn().mockResolvedValue({
      success: true,
      message: 'Job draft created successfully',
      data: baseDraft,
    }),
    updateJob: vi.fn().mockResolvedValue({
      success: true,
      message: 'Job updated successfully',
      data: { ...baseDraft, title: 'Updated Engineer' },
    }),
    publishJob: vi.fn().mockResolvedValue({
      success: true,
      message: 'Job published successfully',
      data: { ...baseDraft, status: 'PUBLISHED' },
    }),
    unpublishJob: vi.fn().mockResolvedValue({
      success: true,
      message: 'Job unpublished successfully',
      data: { ...baseDraft, status: 'UNPUBLISHED' },
    }),
    closeJob: vi.fn().mockResolvedValue({
      success: true,
      message: 'Job closed successfully',
      data: { ...baseDraft, status: 'CLOSED' },
    }),
    ...overrides,
  };
}

function renderEditor(initialEntry: string, client: JobApiClient) {
  const memoryRouter = createMemoryRouter(
    [
      { path: ROUTES.RECRUITER_JOBS, element: <div>Jobs List</div> },
      {
        path: ROUTES.RECRUITER_JOB_NEW,
        element: <RecruiterJobEditorPage client={client} />,
      },
      {
        path: ROUTES.RECRUITER_JOB_DETAILS,
        element: <RecruiterJobEditorPage client={client} />,
      },
    ],
    { initialEntries: [initialEntry] },
  );

  return {
    user: userEvent.setup(),
    ...render(<RouterProvider router={memoryRouter} />),
  };
}

describe('RecruiterJobEditorPage', () => {
  it('saves a partial draft and prevents duplicate skills across groups', async () => {
    const client = createMockClient();
    const { user } = renderEditor(ROUTES.RECRUITER_JOB_NEW, client);

    await user.type(screen.getByLabelText(/job title/i), 'Platform Engineer');
    await user.type(
      screen.getByLabelText(/^required skills/i),
      'TypeScript{Enter}',
    );
    await user.type(
      screen.getByLabelText(/^preferred skills/i),
      '  typescript  {Enter}',
    );

    expect(
      screen.getByText(/already added in required skills/i),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    await waitFor(() => {
      expect(client.createDraft).toHaveBeenCalledWith({
        title: 'Platform Engineer',
        requiredSkills: ['TypeScript'],
      });
    });
  });

  it('sends only changed fields when updating an existing draft', async () => {
    const client = createMockClient();
    const { user } = renderEditor(`/organization/jobs/${baseDraft.id}`, client);

    const titleInput = await screen.findByLabelText(/job title/i);
    await user.clear(titleInput);
    await user.type(titleInput, 'Updated Engineer');
    await user.click(screen.getByRole('button', { name: 'Save draft changes' }));

    await waitFor(() => {
      expect(client.updateJob).toHaveBeenCalledWith(baseDraft.id, {
        title: 'Updated Engineer',
      });
    });
    expect(
      await screen.findByText('Job updated successfully'),
    ).toBeInTheDocument();
  });

  it('blocks publishing an incomplete draft with field-level messages', async () => {
    const client = createMockClient();
    const { user } = renderEditor(ROUTES.RECRUITER_JOB_NEW, client);

    await user.click(screen.getByRole('button', { name: 'Publish' }));

    expect(client.createDraft).not.toHaveBeenCalled();
    expect(client.publishJob).not.toHaveBeenCalled();
    expect(
      screen.getByText('Job title is required to publish.'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Job description is required to publish.'),
    ).toBeInTheDocument();
  });

  it('renders closed jobs in read-only mode without edit or lifecycle controls', async () => {
    const client = createMockClient({
      getJobById: vi.fn().mockResolvedValue({
        success: true,
        message: 'ok',
        data: { ...baseDraft, status: 'CLOSED' },
      }),
    });

    renderEditor(`/organization/jobs/${baseDraft.id}`, client);

    expect(
      await screen.findByText('This job posting is closed'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/job title/i)).toBeDisabled();
    expect(
      screen.queryByRole('button', { name: /save draft changes/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /publish/i }),
    ).not.toBeInTheDocument();
  });

  it('shows a reload action on 409 conflict', async () => {
    const client = createMockClient({
      updateJob: vi.fn().mockRejectedValue({
        kind: 'HTTP_ERROR',
        message: 'Job changed. Retry the update.',
        status: 409,
        isCancelled: false,
      }),
    });

    const { user } = renderEditor(`/organization/jobs/${baseDraft.id}`, client);
    const titleInput = await screen.findByLabelText(/job title/i);
    await user.clear(titleInput);
    await user.type(titleInput, 'Conflicting Title');
    await user.click(screen.getByRole('button', { name: 'Save draft changes' }));

    expect(
      await screen.findByText('Job changed. Retry the update.'),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Reload latest version' }),
    );
    await waitFor(() => {
      expect(client.getJobById).toHaveBeenCalledTimes(2);
    });
  });
});
