import type { ResumeRules } from '../types/resume.types';

export const DEFAULT_RESUME_RULES: ResumeRules = {
  acceptedFormats: ['.pdf', '.docx'],
  acceptedMimeTypes: [
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ],
  maxSizeBytes: 5 * 1024 * 1024, // 5 MB
  maxResumesPerUser: 5,
};

export function formatResumeSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(1)} MB`;
}

export function formatResumeDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatAcceptedFormats(formats: readonly string[]): string {
  const labels = formats.map((ext) => ext.replace(/^\./, '').toUpperCase());
  if (labels.length === 0) return 'PDF or DOCX';
  if (labels.length === 1) return labels[0];
  return `${labels.slice(0, -1).join(', ')} or ${labels[labels.length - 1]}`;
}

export function formatMaxSizeLabel(maxSizeBytes: number): string {
  const mb = maxSizeBytes / (1024 * 1024);
  return Number.isInteger(mb) ? `${mb} MB` : `${mb.toFixed(1)} MB`;
}

export function validateResumeFile(file: File, rules: ResumeRules): string | null {
  if (file.size === 0) {
    return 'The selected file is empty. Please choose a valid resume.';
  }

  if (file.size > rules.maxSizeBytes) {
    return `File size exceeds the ${formatMaxSizeLabel(rules.maxSizeBytes)} limit.`;
  }

  const lowerName = file.name.toLowerCase();
  const hasAllowedExtension = rules.acceptedFormats.some((ext) =>
    lowerName.endsWith(ext.toLowerCase()),
  );
  const hasAllowedMime =
    !file.type || rules.acceptedMimeTypes.includes(file.type);

  if (!hasAllowedExtension || !hasAllowedMime) {
    return `Unsupported format. Please upload a ${formatAcceptedFormats(rules.acceptedFormats)} file.`;
  }

  return null;
}
