import Link from 'next/link';

export function BrandLogo({
  href = '/',
  inverted = false,
  compact = false,
}: {
  href?: string;
  inverted?: boolean;
  compact?: boolean;
}) {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5 focus:outline-none">
      <svg
        width="32"
        height="32"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          width="32"
          height="32"
          rx="6"
          fill={inverted ? '#FFFFFF' : '#0A1330'}
        />
        <path
          d="M9 8V24M9 16L17.5 8M13.5 12L21 24"
          stroke={inverted ? '#0A1330' : '#FFFFFF'}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="22.5" cy="9.5" r="2.5" fill="#96691D" />
      </svg>
      {!compact ? (
        <div className="leading-tight">
          <div
            className={`font-serif text-base font-semibold ${inverted ? 'text-white' : 'text-navy'}`}
          >
            Kryzora Solutions
          </div>
          <div
            className={`text-[11px] font-medium tracking-wide ${inverted ? 'text-mist-200' : 'text-muted'}`}
          >
            Innovate | Build | Scale
          </div>
        </div>
      ) : null}
    </Link>
  );
}
