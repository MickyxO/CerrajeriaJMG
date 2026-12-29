export default function IconoControl({ className = "h-6 w-6", ...rest }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...rest}
    >
      <rect x="5" y="2" width="14" height="20" rx="3" />
      <circle cx="12" cy="13" r="3" />
      <line x1="12" y1="6" x2="12.01" y2="6" />
    </svg>
  );
}
