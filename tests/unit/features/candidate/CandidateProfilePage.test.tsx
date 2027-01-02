import { configureStore } from '@reduxjs/toolkit';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CandidateProfilePage } from '../../../../src/features/candidate';
import { candidateProfileService } from '../../../../src/features/candidate/services/candidateProfile.service';
import type { CandidateProfile } from '../../../../src/features/candidate';
import { rootReducer } from '../../../../src/store/rootReducer';

vi.mock(
  '../../../../src/features/candidate/services/candidateProfile.service',
  async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import('../../../../src/features/candidate/services/candidateProfile.service')
      >();
    return {
      ...actual,
      candidateProfileService: {
        getProfile: vi.fn(),
        createProfile: vi.fn(),
        updateProfile: vi.fn(),
        addExperience: vi.fn(),
        updateExperience: vi.fn(),
        deleteExperience: vi.fn(),
        addEducation: vi.fn(),
        updateEducation: vi.fn(),
        deleteEducation: vi.fn(),
      },
    };
  },
);

const mockedService = vi.mocked(candidateProfileService);

const baseProfile: CandidateProfile = {
  id: 'cand-1',
  headline: 'Full-stack developer · Entry level',
  phone: '9876543210',
  location: 'Kochi, Kerala, India',
  dateOfBirth: '2001-05-14',
  portfolioUrl: 'https://mujthab.dev',
  linkedinUrl: 'https://linkedin.com/in/mujthab',
  githubUrl: 'https://github.com/mujthab',
  about: 'Building reliable web applications.',
};

function renderWithAuth(ui: React.ReactElement) {
  const store = configureStore({
    reducer: rootReducer,
    preloadedState: {
      auth: {
        user: {
          id: 'user-cand-1',
          name: 'Muhammed Mujthab',
          email: 'mujthab@example.com',
          role: 'CANDIDATE',
          status: 'ACTIVE',
        },
        accessToken: 'candidate-token',
        isAuthenticated: true,
        loading: false,
        error: null,
        otpEmail: null,
        otpPurpose: null,
        resetToken: null,
        userRole: null,
        sessionGeneration: 0,
        pendingVerificationEmail: null,
        otpResentMessage: null,
      },
    },
  });
  return {
    store,
    ...render(<Provider store={store}>{ui}</Provider>),
  };
}

describe('CandidateProfilePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders Redux name/email, About me card, and Edit profile button without excluded sections', async () => {
    mockedService.getProfile.mockResolvedValue({
      success: true,
      message: 'Fetched',
      data: { profile: baseProfile },
    });

    renderWithAuth(<CandidateProfilePage />);

    expect(
      await screen.findByRole('heading', { name: 'Muhammed Mujthab' }),
    ).toBeInTheDocument();
    expect(screen.getByText('mujthab@example.com')).toBeInTheDocument();
    expect(screen.getByText('9876543210')).toBeInTheDocument();
    expect(screen.getByText('May 14, 2001')).toBeInTheDocument();
    expect(screen.getByText('https://github.com/mujthab')).toBeInTheDocument();
    expect(screen.getByText('About me')).toBeInTheDocument();
    expect(
      screen.getByText('Building reliable web applications.'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /edit profile/i }),
    ).toBeInTheDocument();

    expect(screen.queryByText('Your profile')).not.toBeInTheDocument();
    expect(screen.queryByText('Preview profile')).not.toBeInTheDocument();
    expect(screen.getByText('Experience')).toBeInTheDocument();
    expect(screen.getByText('Education')).toBeInTheDocument();
    expect(screen.getByText('Top skills')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /add resume/i }),
    ).toBeInTheDocument();
  });

  it('allows saving empty optional fields when creating profile', async () => {
    const user = userEvent.setup();
    mockedService.getProfile.mockResolvedValue({
      success: true,
      message: 'Not set',
      data: { profile: null },
    });
    mockedService.createProfile.mockResolvedValue({
      success: true,
      message: 'Candidate profile created.',
      data: {
        profile: {
          id: 'cand-new',
          headline: null,
          phone: null,
          location: null,
          portfolioUrl: null,
          linkedinUrl: null,
          about: null,
        },
      },
    });

    renderWithAuth(<CandidateProfilePage />);

    await user.click(
      await screen.findByRole('button', { name: /edit profile/i }),
    );
    await user.click(screen.getByRole('button', { name: 'Save profile' }));

    expect(mockedService.createProfile).toHaveBeenCalledWith(
      expect.objectContaining({
        phone: null,
        location: null,
        about: null,
      }),
      expect.any(AbortSignal),
    );
    expect(
      await screen.findByText('Candidate profile created.'),
    ).toBeInTheDocument();
  });

  it('updates name in auth state and supports custom date of birth picker and github link', async () => {
    const user = userEvent.setup();
    Element.prototype.scrollIntoView = vi.fn();

    mockedService.getProfile.mockResolvedValue({
      success: true,
      message: 'Fetched',
      data: { profile: baseProfile },
    });
    mockedService.updateProfile.mockResolvedValue({
      success: true,
      message: 'Profile updated.',
      data: {
        profile: {
          ...baseProfile,
          name: 'Mujthab K',
          dateOfBirth: '2001-05-10',
          githubUrl: 'https://github.com/mujthab-k',
        },
      },
    });

    const { store } = renderWithAuth(<CandidateProfilePage />);

    await user.click(
      await screen.findByRole('button', { name: /edit profile/i }),
    );

    const nameInput = screen.getByLabelText(/full name/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Mujthab K');

    const githubInput = screen.getByLabelText(/github/i);
    await user.clear(githubInput);
    await user.type(githubInput, 'https://github.com/mujthab-k');

    await user.click(screen.getByLabelText(/^date of birth$/i));
    const calendarDialog = await screen.findByRole('dialog', {
      name: /choose date of birth/i,
    });
    await user.click(within(calendarDialog).getByRole('button', { name: '10' }));

    await user.click(screen.getByRole('button', { name: 'Save profile' }));

    expect(mockedService.updateProfile).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Mujthab K',
        dateOfBirth: '2001-05-10',
        githubUrl: 'https://github.com/mujthab-k',
      }),
      expect.any(AbortSignal),
    );
    expect(store.getState().auth.user?.name).toBe('Mujthab K');
  });

  it('validates whitespace-only values, numeric phone, and URLs in modal', async () => {
    const user = userEvent.setup();
    Element.prototype.scrollIntoView = vi.fn();

    renderWithAuth(<CandidateProfilePage profile={null} />);

    await user.click(screen.getByRole('button', { name: /edit profile/i }));
    await user.type(screen.getByLabelText(/headline/i), '   ');
    await user.type(screen.getByLabelText(/phone/i), 'abc123');
    await user.type(screen.getByLabelText(/location/i), '   ');
    await user.type(screen.getByLabelText(/portfolio/i), 'not-a-url');
    await user.type(screen.getByLabelText(/linkedin/i), 'bad-url');
    await user.type(screen.getByLabelText(/about me/i), '   ');

    await user.click(screen.getByRole('button', { name: 'Save profile' }));

    expect(
      screen.getByText('Headline cannot be whitespace only.'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Phone number must contain numbers only.'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Location cannot be whitespace only.'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/enter a valid url \(e\.g\. https:\/\/portfolio\.dev\)/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/enter a valid url \(e\.g\. https:\/\/linkedin\.com/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText('About me cannot be whitespace only.'),
    ).toBeInTheDocument();

    const phoneInput = screen.getByLabelText(/phone/i);
    await user.clear(phoneInput);
    await user.type(phoneInput, '12345');
    await user.click(screen.getByRole('button', { name: 'Save profile' }));
    expect(
      screen.getByText('Phone number must be exactly 10 digits.'),
    ).toBeInTheDocument();

    await user.clear(phoneInput);
    await user.type(phoneInput, '12345678901');
    expect((phoneInput as HTMLInputElement).value).toBe('1234567890');
  });

  it('maps backend field validation errors inside the modal', async () => {
    const user = userEvent.setup();
    Element.prototype.scrollIntoView = vi.fn();

    mockedService.getProfile.mockResolvedValue({
      success: true,
      message: 'Fetched',
      data: { profile: baseProfile },
    });
    mockedService.updateProfile.mockRejectedValue({
      kind: 'validation',
      status: 400,
      message: 'Validation failed',
      isCancelled: false,
      data: {
        success: false,
        message: 'Validation failed',
        error: {
          code: 'VALIDATION_ERROR',
          details: [
            {
              location: 'body',
              path: 'phone',
              message: 'Phone number is already registered',
            },
          ],
        },
      },
    });

    renderWithAuth(<CandidateProfilePage />);

    await user.click(
      await screen.findByRole('button', { name: /edit profile/i }),
    );
    await user.click(screen.getByRole('button', { name: 'Save profile' }));

    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByText('Phone number is already registered'),
    ).toBeInTheDocument();
  });

  it('shows Add photo prompt when no photo is set, and Edit photo with delete when photo exists', async () => {
    const user = userEvent.setup();

    mockedService.getProfile.mockResolvedValueOnce({
      success: true,
      message: 'Fetched',
      data: {
        profile: {
          ...baseProfile,
          profileImageUrl: null,
        },
      },
    });

    const firstRender = renderWithAuth(<CandidateProfilePage />);

    expect(
      await screen.findByRole('button', { name: /add photo/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /delete profile photo/i }),
    ).not.toBeInTheDocument();

    firstRender.unmount();

    mockedService.getProfile.mockResolvedValueOnce({
      success: true,
      message: 'Fetched',
      data: {
        profile: {
          ...baseProfile,
          id: 'cand-2',
          profileImageUrl: 'data:image/png;base64,abc123',
        },
      },
    });

    renderWithAuth(<CandidateProfilePage />);

    expect(
      await screen.findByRole('button', { name: /edit photo/i }),
    ).toBeInTheDocument();
    const deleteButton = screen.getByRole('button', {
      name: /delete profile photo/i,
    });
    expect(deleteButton).toBeInTheDocument();

    await user.click(deleteButton);

    expect(
      screen.getByRole('button', { name: /add photo/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /delete profile photo/i }),
    ).not.toBeInTheDocument();
  });

  it('rejects invalid file formats and files larger than 2 MB', async () => {
    mockedService.getProfile.mockResolvedValueOnce({
      success: true,
      message: 'Fetched',
      data: { profile: null },
    });

    renderWithAuth(<CandidateProfilePage />);

    const input = await screen.findByLabelText('Upload profile photo');

    const invalidFile = new File(['bad'], 'avatar.gif', { type: 'image/gif' });
    fireEvent.change(input, { target: { files: [invalidFile] } });

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /png, jpg, or jpeg/i,
    );

    const oversizedFile = new File(['x'], 'large.png', { type: 'image/png' });
    Object.defineProperty(oversizedFile, 'size', {
      value: 2 * 1024 * 1024 + 1,
    });
    fireEvent.change(input, { target: { files: [oversizedFile] } });

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /2 mb or less/i,
    );
  });

  it('opens the Adjust photo crop modal when a valid PNG is selected', async () => {
    mockedService.getProfile.mockResolvedValueOnce({
      success: true,
      message: 'Fetched',
      data: { profile: null },
    });

    class MockFileReader {
      result: string | ArrayBuffer | null = null;
      onload: ((this: FileReader, ev: ProgressEvent<FileReader>) => unknown) | null = null;
      readAsDataURL() {
        this.result = 'data:image/png;base64,validdata';
        if (this.onload) {
          this.onload.call(
            this as unknown as FileReader,
            {} as ProgressEvent<FileReader>,
          );
        }
      }
    }

    vi.stubGlobal('FileReader', MockFileReader);

    try {
      renderWithAuth(<CandidateProfilePage />);

      const input = await screen.findByLabelText('Upload profile photo');
      const validFile = new File(['png-bytes'], 'avatar.png', {
        type: 'image/png',
      });
      fireEvent.change(input, { target: { files: [validFile] } });

      const dialog = await screen.findByRole('dialog');
      expect(
        within(dialog).getByRole('heading', { name: 'Adjust photo' }),
      ).toBeInTheDocument();
      expect(
        within(dialog).getByText('Drag the box to adjust the position'),
      ).toBeInTheDocument();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('adds and removes skills inline with whitespace validation', async () => {
    const user = userEvent.setup();
    mockedService.getProfile.mockResolvedValue({
      success: true,
      message: 'Fetched',
      data: {
        profile: {
          ...baseProfile,
          skills: ['React'],
        },
      },
    });
    mockedService.updateProfile.mockResolvedValue({
      success: true,
      message: 'Updated',
      data: {
        profile: {
          ...baseProfile,
          skills: ['React', 'TypeScript'],
        },
      },
    });

    renderWithAuth(<CandidateProfilePage />);

    const skillInput = await screen.findByLabelText('Add skill');
    await user.type(skillInput, '   ');
    await user.click(screen.getByRole('button', { name: 'Add' }));
    expect(
      screen.getByText('Skill cannot be empty or whitespace only'),
    ).toBeInTheDocument();

    await user.clear(skillInput);
    await user.type(skillInput, 'TypeScript');
    await user.click(screen.getByRole('button', { name: 'Add' }));

    expect(mockedService.updateProfile).toHaveBeenCalledWith(
      { skills: ['React', 'TypeScript'] },
      expect.any(AbortSignal),
    );
    expect(await screen.findByText('TypeScript')).toBeInTheDocument();

    mockedService.updateProfile.mockResolvedValueOnce({
      success: true,
      message: 'Updated',
      data: {
        profile: {
          ...baseProfile,
          skills: ['React'],
        },
      },
    });

    await user.click(
      screen.getByRole('button', { name: 'Remove skill TypeScript' }),
    );
    expect(mockedService.updateProfile).toHaveBeenLastCalledWith(
      { skills: ['React'] },
      expect.any(AbortSignal),
    );
  });

  it('opens shared timeline modal for experience and education, enforces Present vs End date, and deletes entries', async () => {
    const user = userEvent.setup();
    mockedService.getProfile.mockResolvedValue({
      success: true,
      message: 'Fetched',
      data: {
        profile: {
          ...baseProfile,
          experiences: [
            {
              id: 'exp-1',
              companyName: 'Nexa Labs',
              jobRole: 'Frontend Engineer',
              startDate: '2024-01-01',
              endDate: null,
              isCurrent: true,
            },
          ],
          educations: [
            {
              id: 'edu-1',
              institute: 'CUSAT',
              course: 'B.Tech CSE',
              startDate: '2019-08-01',
              endDate: '2023-05-30',
              isCurrent: false,
            },
          ],
        },
      },
    });
    mockedService.deleteExperience.mockResolvedValue({
      success: true,
      message: 'Experience deleted successfully',
      data: null,
    });
    mockedService.deleteEducation.mockResolvedValue({
      success: true,
      message: 'Education deleted successfully',
      data: null,
    });

    renderWithAuth(<CandidateProfilePage />);

    expect(await screen.findByText('Frontend Engineer')).toBeInTheDocument();
    expect(screen.getByText('B.Tech CSE')).toBeInTheDocument();

    // Open for Experience -> Company name & Job role labels
    await user.click(screen.getByRole('button', { name: /add experience/i }));
    let dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByLabelText(/company name/i)).toBeInTheDocument();
    expect(within(dialog).getByLabelText(/job role/i)).toBeInTheDocument();

    const presentCheckbox = within(dialog).getByRole('checkbox');
    const endDateButton = within(dialog).getByRole('button', {
      name: /end date/i,
    });
    expect(endDateButton).not.toBeDisabled();
    await user.click(presentCheckbox);
    expect(endDateButton).toBeDisabled();

    await user.click(
      within(dialog).getByRole('button', { name: /cancel/i }),
    );

    // Open for Education -> Institute & Course labels
    await user.click(screen.getByRole('button', { name: 'Add education' }));
    dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByLabelText(/institute/i)).toBeInTheDocument();
    expect(within(dialog).getByLabelText(/course/i)).toBeInTheDocument();
    await user.click(
      within(dialog).getByRole('button', { name: /cancel/i }),
    );

    // Delete experience and education
    await user.click(
      screen.getByRole('button', { name: 'Delete experience Frontend Engineer' }),
    );
    expect(mockedService.deleteExperience).toHaveBeenCalledWith(
      'exp-1',
      expect.any(AbortSignal),
    );

    await user.click(
      screen.getByRole('button', { name: 'Delete education B.Tech CSE' }),
    );
    expect(mockedService.deleteEducation).toHaveBeenCalledWith(
      'edu-1',
      expect.any(AbortSignal),
    );
  });

  it('shows Add resume button when no primary resume exists, and displays only the primary resume when present', async () => {
    mockedService.getProfile.mockResolvedValueOnce({
      success: true,
      message: 'Fetched',
      data: {
        profile: {
          ...baseProfile,
          resumes: [],
        },
      },
    });

    const firstRender = renderWithAuth(<CandidateProfilePage />);

    expect(
      await screen.findByRole('button', { name: /add resume/i }),
    ).toBeInTheDocument();

    firstRender.unmount();

    mockedService.getProfile.mockResolvedValueOnce({
      success: true,
      message: 'Fetched',
      data: {
        profile: {
          ...baseProfile,
          resumes: [
            {
              id: 'res-1',
              fileName: 'Old-Resume.pdf',
              fileSize: 1024 * 1024,
              uploadedAt: '2026-12-01T00:00:00.000Z',
              isCurrent: false,
            },
            {
              id: 'res-2',
              fileName: 'Primary-Resume.pdf',
              fileSize: Math.round(2.4 * 1024 * 1024),
              uploadedAt: '2026-12-28T00:00:00.000Z',
              isCurrent: true,
            },
          ],
        },
      },
    });

    renderWithAuth(<CandidateProfilePage />);

    expect(await screen.findByText('Primary-Resume.pdf')).toBeInTheDocument();
    expect(screen.queryByText('Old-Resume.pdf')).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /more details/i }),
    ).toBeInTheDocument();
  });
});
