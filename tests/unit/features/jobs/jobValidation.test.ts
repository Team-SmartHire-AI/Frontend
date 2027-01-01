import { describe, expect, it } from 'vitest';
import type { Job } from '../../../../src/features/jobs/types/job.types';
import {
  buildCreateJobPayload,
  buildJobPatch,
  createEmptyJobFormValues,
  jobToFormValues,
  mapApiJobErrors,
  normalizeSkill,
  validateJobForm,
  validateSkillAddition,
} from '../../../../src/features/jobs/utils/jobValidation';

const sampleJob: Job = {
  id: '507f1f77bcf86cd799439011',
  recruiterId: '11111111-1111-4111-8111-111111111111',
  status: 'DRAFT',
  title: 'Backend Engineer',
  description: 'Build reliable APIs',
  responsibilities: ['Maintain Express services'],
  requiredSkills: ['TypeScript', 'Node.js'],
  preferredSkills: ['Docker'],
  minExperience: 2,
  maxExperience: 5,
  educationalQualifications: ['B.Sc. Computer Science'],
  createdAt: '2026-12-30T10:00:00.000Z',
  updatedAt: '2026-12-30T10:00:00.000Z',
};

describe('jobValidation', () => {
  it('normalizes extra whitespace in skill names', () => {
    expect(normalizeSkill('  Node.js   Express  ')).toBe('Node.js Express');
  });

  it('prevents duplicate skills within the same group and across both groups', () => {
    expect(
      validateSkillAddition('  typescript ', 'requiredSkills', ['TypeScript'], ['Docker']),
    ).toMatch(/already added in this group/i);

    expect(
      validateSkillAddition('TYPESCRIPT', 'preferredSkills', ['TypeScript'], ['Docker']),
    ).toMatch(/required skills/i);

    expect(
      validateSkillAddition('docker', 'requiredSkills', ['TypeScript'], ['Docker']),
    ).toMatch(/preferred skills/i);

    expect(
      validateSkillAddition('   ', 'requiredSkills', [], []),
    ).toMatch(/cannot be blank/i);

    expect(
      validateSkillAddition('MongoDB', 'requiredSkills', ['TypeScript'], ['Docker']),
    ).toBeNull();
  });

  it('allows incomplete drafts but enforces mandatory fields on publish', () => {
    const empty = createEmptyJobFormValues();
    expect(validateJobForm(empty, 'draft')).toEqual({});

    const publishErrors = validateJobForm(empty, 'publish');
    expect(publishErrors.title).toBeDefined();
    expect(publishErrors.description).toBeDefined();
    expect(publishErrors.responsibilities).toBeDefined();
    expect(publishErrors.requiredSkills).toBeDefined();
  });

  it('rejects negative experience, inverted ranges, and blank qualifications', () => {
    const errors = validateJobForm(
      {
        ...createEmptyJobFormValues(),
        minExperience: '-1',
        maxExperience: '2',
        educationalQualifications: ['   '],
      },
      'draft',
    );
    expect(errors.minExperience).toMatch(/negative/i);
    expect(errors.educationalQualifications).toMatch(/blank/i);

    const inverted = validateJobForm(
      {
        ...createEmptyJobFormValues(),
        minExperience: '6',
        maxExperience: '3',
      },
      'draft',
    );
    expect(inverted.maxExperience).toMatch(/greater than or equal/i);
  });

  it('builds minimal create payloads and partial update patches', () => {
    const created = buildCreateJobPayload({
      ...createEmptyJobFormValues(),
      title: '  Platform Engineer  ',
      requiredSkills: ['  TypeScript  '],
      minExperience: '2.5',
    });
    expect(created).toEqual({
      title: 'Platform Engineer',
      requiredSkills: ['TypeScript'],
      minExperience: 2.5,
    });

    const unchangedValues = jobToFormValues(sampleJob);
    expect(buildJobPatch(sampleJob, unchangedValues)).toEqual({});

    const patched = buildJobPatch(sampleJob, {
      ...unchangedValues,
      title: 'Senior Backend Engineer',
      preferredSkills: ['Docker', 'Kubernetes'],
    });
    expect(patched).toEqual({
      title: 'Senior Backend Engineer',
      preferredSkills: ['Docker', 'Kubernetes'],
    });
  });

  it('maps normalized API validation details to field errors', () => {
    const mapped = mapApiJobErrors({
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
            { path: 'title', message: 'Supply a nonblank value' },
            { path: 'requiredSkills', message: 'Supply at least one nonblank entry' },
          ],
        },
      },
    });

    expect(mapped.status).toBe(400);
    expect(mapped.fieldErrors).toEqual({
      title: 'Supply a nonblank value',
      requiredSkills: 'Supply at least one nonblank entry',
    });
  });
});
