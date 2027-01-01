import { describe, expect, it } from 'vitest';
import reducer, {
  removeAdminCompany,
} from '../../../../src/features/admin/store/adminCompaniesSlice';
import { fetchAdminCompaniesThunk } from '../../../../src/features/admin/store/adminCompaniesThunk';
import type { AdminCompany } from '../../../../src/features/admin/types/adminCompanies.types';

function makeCompany(overrides: Partial<AdminCompany> = {}): AdminCompany {
  return {
    id: 'comp-1',
    organizationId: 'org-1',
    name: 'Orbit Systems',
    email: 'hr@orbit.com',
    domain: 'orbit.com',
    accountStatus: 'ACTIVE',
    organizationStatus: 'VERIFIED',
    status: 'verified',
    createdAt: '2026-01-15T10:00:00.000Z',
    updatedAt: '2026-01-15T10:00:00.000Z',
    ...overrides,
  };
}

describe('adminCompaniesSlice removeAdminCompany', () => {
  it('decrements total and matching status count without clobbering multi-page stats', () => {
    const seededState = reducer(
      undefined,
      fetchAdminCompaniesThunk.fulfilled(
        {
          companies: [
            makeCompany({ id: 'comp-1', status: 'verified' }),
            makeCompany({ id: 'comp-2', status: 'pending' }),
          ],
          stats: {
            total: 25,
            verified: 12,
            pending: 8,
            rejected: 4,
            flagged: 1,
          },
          pagination: {
            page: 1,
            limit: 20,
            total: 21,
            totalPages: 2,
          },
        },
        'req-1',
        undefined,
      ),
    );

    const next = reducer(seededState, removeAdminCompany('comp-1'));

    expect(next.companies.map((c) => c.id)).toEqual(['comp-2']);
    expect(next.pagination).toEqual({
      page: 1,
      limit: 20,
      total: 20,
      totalPages: 1,
    });
    expect(next.stats).toEqual({
      total: 24,
      verified: 11,
      pending: 8,
      rejected: 4,
      flagged: 1,
    });
  });

  it('clamps stats and pagination counts at 0 when removing the last item', () => {
    const seededState = reducer(
      undefined,
      fetchAdminCompaniesThunk.fulfilled(
        {
          companies: [makeCompany({ id: 'comp-1', status: 'pending' })],
          stats: {
            total: 0,
            verified: 0,
            pending: 0,
            rejected: 0,
            flagged: 0,
          },
          pagination: {
            page: 1,
            limit: 20,
            total: 0,
            totalPages: 1,
          },
        },
        'req-1',
        undefined,
      ),
    );

    const next = reducer(seededState, removeAdminCompany('comp-1'));

    expect(next.companies).toHaveLength(0);
    expect(next.pagination.total).toBe(0);
    expect(next.pagination.totalPages).toBe(1);
    expect(next.stats.total).toBe(0);
    expect(next.stats.pending).toBe(0);
  });

  it('leaves state unchanged when removing a company not present in the current page', () => {
    const seededState = reducer(
      undefined,
      fetchAdminCompaniesThunk.fulfilled(
        {
          companies: [makeCompany({ id: 'comp-1', status: 'rejected' })],
          stats: {
            total: 5,
            verified: 2,
            pending: 1,
            rejected: 2,
            flagged: 0,
          },
          pagination: {
            page: 1,
            limit: 20,
            total: 5,
            totalPages: 1,
          },
        },
        'req-1',
        undefined,
      ),
    );

    const next = reducer(seededState, removeAdminCompany('missing-id'));

    expect(next.companies).toHaveLength(1);
    expect(next.pagination.total).toBe(5);
    expect(next.stats).toEqual(seededState.stats);
  });
});
