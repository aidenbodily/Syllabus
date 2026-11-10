import LoaderCircle from 'lucide-react/icons/loader-circle';

// The icon is decorative; the surrounding text announces the actual operation.
export function Spinner({ size = 16 }) {
  return (
    <LoaderCircle className="syllabus-spinner" size={size} aria-hidden="true" focusable="false" />
  );
}

export function LoadingIndicator({ children, className = '' }) {
  return (
    <p role="status" aria-live="polite" className={`loading-indicator ${className}`}>
      <Spinner />
      <span>{children}</span>
    </p>
  );
}
