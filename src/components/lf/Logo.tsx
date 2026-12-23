export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="16" className="fill-primary" />
      <circle cx="28" cy="28" r="12" fill="none" strokeWidth="6" className="stroke-lime" />
      <path d="M37 37l11 11" strokeWidth="6" strokeLinecap="round" className="stroke-lime" />
      <circle cx="28" cy="28" r="3.5" className="fill-primary-foreground" />
    </svg>
  );
}
