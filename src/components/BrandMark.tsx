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
      <rect width="36" height="36" rx="10" fill="#FF5C38" />
      <rect x="8.5" y="14" width="3.5" height="8" rx="1.75" fill="#0F1115" opacity="0.7" />
      <rect x="14" y="9" width="3.5" height="18" rx="1.75" fill="#0F1115" />
      <rect x="19.5" y="12.5" width="3.5" height="11" rx="1.75" fill="#0F1115" opacity="0.85" />
      <circle cx="27" cy="18" r="2.2" fill="#FFFFFF" />
    </svg>
  );
}
