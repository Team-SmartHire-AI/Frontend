import { configureStore } from '@reduxjs/toolkit';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { logout } from '../../../../src/features/auth/store/authSlice';
import { refreshSessionThunk } from '../../../../src/features/auth/store/authThunk';
import { organizationProfileService } from '../../../../src/features/organization/services/organizationProfile.service';
import {
  fetchOrganizationProfileThunk,
  updateOrganizationProfileThunk,
} from '../../../../src/features/organization/store/organizationProfileThunk';
import type { OrganizationProfile } from '../../../../src/features/organization/types/organization.types';
import { endSessionRequests } from '../../../../src/services/api/session';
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

function makeProfile(id: string, name: string): OrganizationProfile {
  return {
    id,
    name,
    shortDescription: 'Desc',
    about: '<p>About</p>',
    location: 'Kochi',
    industry: 'IT',
    employeeCount: 25,
    websiteUrl: 'https://example.com',
    tags: [],
    bannerUrl: null,
    logoUrl: null,
  };
}

describe('organizationProfileSlice session guards', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    endSessionRequests();
  });

  it('aborts in-flight requests via sessionSignal on endSessionRequests and ignores stale responses', async () => {
    let capturedSignal: AbortSignal | undefined;
    let resolveUserARequest!: (value: {
      success: boolean;
      message: string;
      data: { profile: OrganizationProfile };
    }) => void;

    mockedService.getProfile.mockImplementation((signal) => {
      capturedSignal = signal;
      return new Promise((resolve) => {
        resolveUserARequest = resolve;
      });
    });

    const store = configureStore({
      reducer: rootReducer,
      preloadedState: {
        auth: {
          ...rootReducer.auth(undefined, { type: "@@INIT" }),
          user: {
            id: 'user-a',
            name: 'User A',
            email: 'a@example.com',
            role: 'RECRUITER',
            status: 'ACTIVE',
          },
          accessToken: 'token-a',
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

    const pendingFetch = store.dispatch(fetchOrganizationProfileThunk());
    expect(capturedSignal?.aborted).toBe(false);

    // User A logs out -> sessionSignal aborts & sessionGeneration increments
    endSessionRequests();
    store.dispatch(logout());
    expect(capturedSignal?.aborted).toBe(true);
    expect(store.getState().organizationProfile.sessionGeneration).toBe(1);

    // Even if User A's HTTP response resolves late, it must not populate state
    resolveUserARequest({
      success: true,
      message: 'Fetched',
      data: { profile: makeProfile('org-a', 'User A Org') },
    });
    await pendingFetch;

    expect(store.getState().organizationProfile.profile).toBeNull();
    expect(store.getState().organizationProfile.verified).toBe(false);
  });

  it('ignores out-of-order responses whose requestId is no longer active', async () => {
    let resolveFirst!: (value: {
      success: boolean;
      message: string;
      data: { profile: OrganizationProfile };
    }) => void;

    mockedService.updateProfile
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveFirst = resolve;
          }),
      )
      .mockResolvedValueOnce({
        success: true,
        message: 'Second saved',
        data: { profile: makeProfile('org-1', 'Latest Org Name') },
      });

    const store = configureStore({ reducer: rootReducer });

    const firstPromise = store.dispatch(
      updateOrganizationProfileThunk({ name: 'Stale Org Name' }),
    );
    const secondPromise = store.dispatch(
      updateOrganizationProfileThunk({ name: 'Latest Org Name' }),
    );

    await secondPromise;
    expect(store.getState().organizationProfile.profile?.name).toBe(
      'Latest Org Name',
    );

    resolveFirst({
      success: true,
      message: 'First saved',
      data: { profile: makeProfile('org-1', 'Stale Org Name') },
    });
    await firstPromise;

    expect(store.getState().organizationProfile.profile?.name).toBe(
      'Latest Org Name',
    );
  });

  it('resets state if refreshSessionThunk resolves for a different user', () => {
    const store = configureStore({
      reducer: rootReducer,
      preloadedState: {
        organizationProfile: {
          profile: makeProfile('org-a', 'User A Org'),
          ownerUserId: 'user-a',
          verified: true,
          unavailable: false,
          loading: false,
          saving: false,
          error: null,
          saveError: null,
          fieldErrors: {},
          successMessage: null,
          activeRequestId: null,
          sessionGeneration: 0,
        },
      },
    });

    store.dispatch(
      refreshSessionThunk.fulfilled(
        {
          accessToken: 'token-b',
          user: {
            id: 'user-b',
            name: 'User B',
            email: 'b@example.com',
            role: 'RECRUITER',
            status: 'ACTIVE',
          },
        },
        'req-refresh',
        undefined,
      ),
    );

    const state = store.getState().organizationProfile;
    expect(state.profile).toBeNull();
    expect(state.ownerUserId).toBeNull();
    expect(state.sessionGeneration).toBe(1);
  });
});
