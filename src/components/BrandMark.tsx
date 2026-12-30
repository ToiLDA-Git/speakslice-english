export function BrandMark({ size = 28 }: { size?: number }) {
  return (
    <img
      src="/icon-192.png"
      width={size}
      height={size}
      alt=""
      aria-hidden="true"
      className="rounded-lg shrink-0 object-cover"
    />
  );
}
