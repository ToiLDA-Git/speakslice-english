export function BrandMark({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="10" fill="#2563EB" />
      <rect x="8" y="14" width="3.5" height="8" rx="1.75" fill="#FFFFFF" opacity="0.75" />
      <rect x="13.5" y="9.5" width="3.5" height="17" rx="1.75" fill="#FFFFFF" />
      <rect x="19" y="12.5" width="3.5" height="11" rx="1.75" fill="#FFFFFF" opacity="0.9" />
      <path
        d="M25.5 11.5C27.9 13.5 29.2 15.8 29.2 18C29.2 20.2 27.9 22.5 25.5 24.5"
        stroke="#BFDBFE"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}
