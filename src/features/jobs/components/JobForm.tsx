import type { FormEvent } from 'react';
import { Button, Input } from '../../../components/ui';
import type {
  Job,
  JobFieldErrorKey,
  JobFieldErrors,
  JobFormValues,
  JobLifecycleAction,
} from '../types/job.types';
import { SkillTagInput } from './SkillTagInput';
import { StringListEditor } from './StringListEditor';

interface JobFormProps {
  job: Job | null;
  values: JobFormValues;
  fieldErrors: JobFieldErrors;
  saving: boolean;
  transitioning: boolean;
  isDirty: boolean;
  isClosed: boolean;
  onChange: <K extends keyof JobFormValues>(
    key: K,
    value: JobFormValues[K],
  ) => void;
  onClearFieldError: (key: JobFieldErrorKey) => void;
  onSave: () => void | Promise<void>;
  onRequestLifecycleAction: (action: JobLifecycleAction) => void;
  onCancel: () => void;
}

export const JobForm = ({
  job,
  values,
  fieldErrors,
  saving,
  transitioning,
  isDirty,
  isClosed,
  onChange,
  onClearFieldError,
  onSave,
  onRequestLifecycleAction,
  onCancel,
}: JobFormProps) => {
  const busy = saving || transitioning;
  const readOnly = isClosed || busy;
  const status = job?.status;

  const clearedSavedMinExp =
    job?.minExperience !== undefined && values.minExperience.trim() === '';
  const clearedSavedMaxExp =
    job?.maxExperience !== undefined && values.maxExperience.trim() === '';

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (readOnly) return;
    void onSave();
  };

  const saveLabel =
    status === 'PUBLISHED'
      ? 'Save changes'
      : job
        ? 'Save draft changes'
        : 'Save draft';

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      <section className="rounded-2xl border border-[#e5e9f2] bg-[#ffffff] p-5 shadow-sm sm:p-6">
        <div className="mb-5">
          <h2 className="text-base font-semibold text-[#101b35]">
            Basic information
          </h2>
          <p className="mt-1 text-xs text-[#64748b]">
            Drafts can be saved with partial details. A title and description
            are required before publishing.
          </p>
        </div>

        <div className="space-y-5">
          <Input
            label="Job title"
            value={values.title}
            disabled={readOnly}
            onChange={(event) => onChange('title', event.target.value)}
            placeholder="e.g., Senior Backend Engineer"
            error={Boolean(fieldErrors.title)}
            errorMessage={fieldErrors.title}
            fullWidth
          />

          <div className="space-y-1.5">
            <label
              htmlFor="job-description"
              className="block text-sm font-medium text-[#1d3157]"
            >
              Job description
              {status === 'PUBLISHED' && (
                <span className="ml-0.5 text-[#d64558]">*</span>
              )}
            </label>
            <textarea
              id="job-description"
              rows={5}
              value={values.description}
              disabled={readOnly}
              onChange={(event) => onChange('description', event.target.value)}
              placeholder="Summarize the role, mission, team context, and impact."
              aria-invalid={Boolean(fieldErrors.description)}
              aria-describedby={
                fieldErrors.description ? 'job-description-error' : undefined
              }
              className={`w-full rounded-lg border bg-[#f5f6fb] px-3.5 py-2.5 text-sm text-[#101b35] placeholder:text-[#94a3b8] focus:bg-[#ffffff] focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60 ${
                fieldErrors.description
                  ? 'border-[#d64558] focus:ring-[#d64558]/20'
                  : 'border-[#dce1eb] focus:border-[#5b4bd6] focus:ring-[#5b4bd6]/20'
              }`}
            />
            {fieldErrors.description && (
              <p
                id="job-description-error"
                role="alert"
                className="text-xs font-medium text-[#d64558]"
              >
                {fieldErrors.description}
              </p>
            )}
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-[#e5e9f2] bg-[#ffffff] p-5 shadow-sm sm:p-6">
        <div className="mb-5">
          <h2 className="text-base font-semibold text-[#101b35]">
            Skills &amp; structured requirements
          </h2>
          <p className="mt-1 text-xs text-[#64748b]">
            Keep required and preferred skills separate for AI screening.
            Duplicate skills across both groups are prevented automatically.
          </p>
        </div>

        <div className="space-y-6">
          <SkillTagInput
            label="Required skills"
            helperText="At least one required skill is needed before publishing."
            group="requiredSkills"
            skills={values.requiredSkills}
            requiredSkills={values.requiredSkills}
            preferredSkills={values.preferredSkills}
            disabled={readOnly}
            required={status === 'PUBLISHED'}
            errorMessage={fieldErrors.requiredSkills}
            onChange={(next) => onChange('requiredSkills', next)}
            onClearError={() => onClearFieldError('requiredSkills')}
          />

          <SkillTagInput
            label="Preferred skills"
            helperText="Optional nice-to-have skills."
            group="preferredSkills"
            skills={values.preferredSkills}
            requiredSkills={values.requiredSkills}
            preferredSkills={values.preferredSkills}
            disabled={readOnly}
            errorMessage={fieldErrors.preferredSkills}
            onChange={(next) => onChange('preferredSkills', next)}
            onClearError={() => onClearFieldError('preferredSkills')}
          />

          <div className="border-t border-[#eef1f6] pt-6">
            <StringListEditor
              label="Responsibilities"
              helperText="At least one responsibility is needed before publishing."
              placeholder="e.g., Design and maintain REST APIs (press Enter)"
              items={values.responsibilities}
              disabled={readOnly}
              required={status === 'PUBLISHED'}
              errorMessage={fieldErrors.responsibilities}
              onChange={(next) => onChange('responsibilities', next)}
              onClearError={() => onClearFieldError('responsibilities')}
            />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-[#e5e9f2] bg-[#ffffff] p-5 shadow-sm sm:p-6">
        <div className="mb-5">
          <h2 className="text-base font-semibold text-[#101b35]">
            Experience &amp; qualifications
          </h2>
          <p className="mt-1 text-xs text-[#64748b]">
            Specify experience in years (decimals allowed, nonnegative).
            Minimum experience cannot exceed maximum experience.
          </p>
        </div>

        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Minimum experience (years)"
              type="number"
              min="0"
              step="0.5"
              value={values.minExperience}
              disabled={readOnly}
              onChange={(event) => onChange('minExperience', event.target.value)}
              placeholder="e.g., 2"
              error={Boolean(fieldErrors.minExperience)}
              errorMessage={fieldErrors.minExperience}
              fullWidth
            />
            <Input
              label="Maximum experience (years)"
              type="number"
              min="0"
              step="0.5"
              value={values.maxExperience}
              disabled={readOnly}
              onChange={(event) => onChange('maxExperience', event.target.value)}
              placeholder="e.g., 5"
              error={Boolean(fieldErrors.maxExperience)}
              errorMessage={fieldErrors.maxExperience}
              fullWidth
            />
          </div>

          {(clearedSavedMinExp || clearedSavedMaxExp) && !isClosed && (
            <p className="text-xs text-[#b45309]">
              Note: Clearing a previously saved experience bound keeps the
              existing server value because partial updates only modify supplied
              numeric bounds. Enter a new value to replace it.
            </p>
          )}

          <div className="border-t border-[#eef1f6] pt-6">
            <StringListEditor
              label="Educational qualifications"
              helperText="Optional degrees, certifications, or equivalent experience."
              placeholder="e.g., B.Sc. in Computer Science (press Enter)"
              items={values.educationalQualifications}
              disabled={readOnly}
              errorMessage={fieldErrors.educationalQualifications}
              onChange={(next) => onChange('educationalQualifications', next)}
              onClearError={() =>
                onClearFieldError('educationalQualifications')
              }
            />
          </div>
        </div>
      </section>

      <div className="flex flex-col-reverse gap-3 rounded-2xl border border-[#e5e9f2] bg-[#ffffff] p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="neutral"
            disabled={busy}
            onClick={onCancel}
          >
            Back to jobs
          </Button>
          {job && isDirty && !isClosed && (
            <span className="text-xs font-medium text-[#b45309]">
              Unsaved changes
            </span>
          )}
        </div>

        {!isClosed && (
          <div className="flex flex-wrap items-center justify-end gap-2">
            {status === 'PUBLISHED' && (
              <Button
                type="button"
                variant="tealOutline"
                disabled={busy}
                onClick={() => onRequestLifecycleAction('unpublish')}
              >
                Unpublish
              </Button>
            )}

            {(status === 'PUBLISHED' || status === 'UNPUBLISHED') && (
              <Button
                type="button"
                variant="red"
                disabled={busy}
                onClick={() => onRequestLifecycleAction('close')}
              >
                Close job
              </Button>
            )}

            <Button
              type="submit"
              variant="darkBlue"
              loading={saving}
              disabled={transitioning || (Boolean(job) && !isDirty)}
            >
              {saveLabel}
            </Button>

            {(!job || status === 'DRAFT' || status === 'UNPUBLISHED') && (
              <Button
                type="button"
                variant="purple"
                loading={transitioning}
                disabled={saving}
                onClick={() => onRequestLifecycleAction('publish')}
              >
                {status === 'UNPUBLISHED' ? 'Republish' : 'Publish'}
              </Button>
            )}
          </div>
        )}
      </div>
    </form>
  );
};
