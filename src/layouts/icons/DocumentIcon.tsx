interface DocumentIconProps {
  className?: string;
}

export const DocumentIcon = ({ className = 'h-5 w-5' }: DocumentIconProps) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M7 3.75h6.75L18.25 8.25v12a1.5 1.5 0 0 1-1.5 1.5H7a1.5 1.5 0 0 1-1.5-1.5V5.25a1.5 1.5 0 0 1 1.5-1.5Z"
    />
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M13.5 3.75V8.5h4.75M8.75 12.75h6.5M8.75 16h4.5"
    />
  </svg>
);
