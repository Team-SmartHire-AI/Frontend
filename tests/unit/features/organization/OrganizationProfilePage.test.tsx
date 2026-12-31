import { configureStore } from '@reduxjs/toolkit';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OrganizationProfilePage } from '../../../../src/features/organization';
import { organizationProfileService } from '../../../../src/features/organization/services/organizationProfile.service';
import type { OrganizationProfile } from '../../../../src/features/organization';
import { rootReducer } from '../../../../src/store/rootReducer';

vi.mock(
  '../../../../src/features/organization/services/organizationProfile.service',
  async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import('../../../../src/features/organization/services/organizationProfile.service')
      >();
    return {
      ...actual,
      organizationProfileService: {
        getProfile: vi.fn(),
        createProfile: vi.fn(),
        updateProfile: vi.fn(),
      },
    };
  },
);

const mockedService = vi.mocked(organizationProfileService);

const baseProfile: OrganizationProfile = {
  id: 'org-1',
  name: 'Nexa Labs',
  shortDescription:
    'Building innovative digital experiences that shape the future.',
  about:
    '<p>Nexa Labs builds <strong>modern</strong> software products.</p><script>alert("xss")</script>',
  bannerUrl: null,
  logoUrl: null,
  location: 'Kochi, Kerala, India',
  industry: 'Information Technology',
  employeeCount: 45,
  websiteUrl: 'https://nexalabs.com',
  tags: ['Web Development', 'Cloud Solutions'],
};

function renderWithStore(ui: React.ReactElement) {
  const store = configureStore({
    reducer: rootReducer,
  });
  return render(<Provider store={store}>{ui}</Provider>);
}

describe('OrganizationProfilePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows setup empty state when backend returns null profile', async () => {
    mockedService.getProfile.mockResolvedValue({
      success: true,
      message: 'No profile found',
      data: { profile: null },
    });

    renderWithStore(<OrganizationProfilePage />);

    expect(
      await screen.findByRole('heading', {
        name: 'Set up your organization profile',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Set up profile' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('Nexa Labs')).not.toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: /jobs/i })).not.toBeInTheDocument();
  });

  it('preserves backend response message and data when editing profile', async () => {
    const user = userEvent.setup();
    mockedService.getProfile.mockResolvedValue({
      success: true,
      message: 'Fetched',
      data: { profile: baseProfile },
    });
    mockedService.updateProfile.mockResolvedValue({
      success: true,
      message: 'Organization details saved on server.',
      data: {
        profile: {
          ...baseProfile,
          name: 'Nexa Labs Global',
        },
      },
    });

    renderWithStore(<OrganizationProfilePage />);

    const editBtn = await screen.findByRole('button', {
      name: /edit profile/i,
    });
    await user.click(editBtn);

    const nameInput = screen.getByLabelText(/company name/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Nexa Labs Global');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(mockedService.updateProfile).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Nexa Labs Global' }),
      expect.any(AbortSignal),
    );
    expect(
      await screen.findByText('Organization details saved on server.'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Nexa Labs Global' }),
    ).toBeInTheDocument();
  });

  it('displays API save and field validation errors inside the modal instead of behind it', async () => {
    const user = userEvent.setup();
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
              path: 'websiteUrl',
              message: 'Website URL is blocked by policy',
            },
            {
              location: 'body',
              path: 'name',
              message: 'Company name is already reserved',
            },
          ],
        },
      },
    });

    renderWithStore(<OrganizationProfilePage />);

    await user.click(
      await screen.findByRole('button', { name: /edit profile/i }),
    );
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByText('Company name is already reserved'),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText('Website URL is blocked by policy'),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText('Company name is already reserved'),
    ).toBeVisible();
  });

  it('scrolls to and focuses the first error field when validation fails on submit', async () => {
    const user = userEvent.setup();
    const scrollIntoViewMock = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoViewMock;

    renderWithStore(<OrganizationProfilePage profile={null} />);

    await user.click(screen.getByRole('button', { name: 'Set up profile' }));
    await user.click(screen.getByRole('button', { name: 'Save profile' }));

    await vi.waitFor(() => {
      expect(scrollIntoViewMock).toHaveBeenCalled();
    });
    expect(screen.getByLabelText(/company name/i)).toHaveFocus();
  });

  it('validates required and whitespace-only fields in setup modal', async () => {
    const user = userEvent.setup();
    renderWithStore(<OrganizationProfilePage profile={null} />);

    await user.click(screen.getByRole('button', { name: 'Set up profile' }));

    await user.type(screen.getByLabelText(/company name/i), '   ');
    await user.type(screen.getByLabelText(/short description/i), '   ');
    await user.type(screen.getByLabelText(/location/i), '   ');
    await user.type(screen.getByLabelText(/industry/i), '   ');
    await user.type(screen.getByLabelText(/number of employees/i), '   ');
    await user.type(screen.getByLabelText(/website link/i), 'not-a-url');

    await user.click(screen.getByRole('button', { name: 'Save profile' }));

    expect(screen.getByText('Company name is required.')).toBeInTheDocument();
    expect(
      screen.getByText('Short description is required.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Location is required.')).toBeInTheDocument();
    expect(screen.getByText('Industry is required.')).toBeInTheDocument();
    expect(
      screen.getByText('Number of employees cannot be whitespace only.'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/enter a valid website url/i),
    ).toBeInTheDocument();
    expect(screen.getByText('About company is required.')).toBeInTheDocument();
  });

  it('renders profile details, Edit profile button, and sanitized About HTML', () => {
    const { container } = renderWithStore(
      <OrganizationProfilePage profile={baseProfile} />,
    );

    expect(
      screen.getByRole('heading', { name: 'Nexa Labs' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /edit profile/i }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: /jobs/i })).not.toBeInTheDocument();
    expect(container.querySelector('script')).not.toBeInTheDocument();
    expect(container.querySelector('strong')).toHaveTextContent('modern');
  });

  it('always renders default banner and hover prompts when no images are set', () => {
    renderWithStore(<OrganizationProfilePage profile={baseProfile} />);

    expect(screen.getByTestId('organization-banner')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /add cover image/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /add photo/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /delete cover image/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /delete profile photo/i }),
    ).not.toBeInTheDocument();
  });

  it('shows edit overlays and delete buttons when bannerUrl and logoUrl are present', async () => {
    const user = userEvent.setup();
    renderWithStore(
      <OrganizationProfilePage
        profile={{
          ...baseProfile,
          bannerUrl: 'https://example.com/banner.png',
          logoUrl: 'https://example.com/logo.png',
        }}
      />,
    );

    expect(
      screen.getByRole('button', { name: /edit cover image/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /edit photo/i }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /delete cover image/i }),
    );
    await user.click(
      screen.getByRole('button', { name: /delete profile photo/i }),
    );

    expect(
      screen.getByRole('button', { name: /add cover image/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /add photo/i }),
    ).toBeInTheDocument();
  });

  it('rejects unsupported file formats and files larger than 2 MB', () => {
    renderWithStore(<OrganizationProfilePage profile={baseProfile} />);

    const avatarInput = screen.getByLabelText('Upload profile photo');
    const invalidTypeFile = new File(['abc'], 'avatar.gif', {
      type: 'image/gif',
    });
    fireEvent.change(avatarInput, { target: { files: [invalidTypeFile] } });

    expect(screen.getByRole('alert')).toHaveTextContent(/png, jpg, or jpeg/i);

    const oversizedFile = new File(
      [new Uint8Array(2 * 1024 * 1024 + 1)],
      'large.png',
      { type: 'image/png' },
    );
    fireEvent.change(avatarInput, { target: { files: [oversizedFile] } });

    expect(screen.getByRole('alert')).toHaveTextContent(/2 mb or less/i);
  });

  it('opens Adjust photo crop modal when a valid image is selected', async () => {
    const mockDataUrl = 'data:image/png;base64,iVBORw0KGgo=';
    class MockFileReader {
      result: string | ArrayBuffer | null = null;
      onload: (() => void) | null = null;
      readAsDataURL() {
        this.result = mockDataUrl;
        this.onload?.();
      }
    }
    vi.stubGlobal('FileReader', MockFileReader);

    renderWithStore(<OrganizationProfilePage profile={baseProfile} />);

    const bannerInput = screen.getByLabelText('Upload cover image');
    const validFile = new File(['img'], 'cover.png', { type: 'image/png' });
    fireEvent.change(bannerInput, { target: { files: [validFile] } });

    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Adjust photo' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Drag the box to adjust the position'),
    ).toBeInTheDocument();

    vi.unstubAllGlobals();
  });
});
