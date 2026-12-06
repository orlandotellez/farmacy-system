/* Inline pharmacy brand mark: a rounded mortar-and-cross glyph drawn with currentColor. */

export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="10" fill="currentColor" />
      <path
        d="M16 8.5v15M8.5 16h15"
        stroke="var(--logo-cross, currentColor)"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      <path
        d="M16 8.5v15M8.5 16h15"
        stroke="var(--logo-cross, currentColor)"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.35"
      />
    </svg>
  );
}
