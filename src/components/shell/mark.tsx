// The coil-m: an "m" drawn as one stroke with a node at each foot, like an inductor's two leads.
// Decorative; the link around it carries the name.
export function Mark({ size = 30 }: { size?: number }) {
  return (
    <svg
      className="coil"
      viewBox="0 0 32 32"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M7 20V11.5a4.5 4.5 0 0 1 9 0a4.5 4.5 0 0 1 9 0V20" />
      <circle cx="7" cy="22.75" r="2.25" />
      <circle cx="25" cy="22.75" r="2.25" className="node" />
    </svg>
  );
}
