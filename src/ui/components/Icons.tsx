import type { JSX } from 'react';

interface IconProps {
  readonly size?: number;
  readonly className?: string;
}

export function StarIcon({
  size = 16,
  className,
  filled = true,
}: IconProps & { readonly filled?: boolean }): JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden className={className}>
      <path
        d="M10 1.8 12.5 7l5.7.7-4.2 3.9 1.1 5.6L10 14.4l-5.1 2.8L6 11.6 1.8 7.7 7.5 7z"
        fill={filled ? '#f2b632' : 'none'}
        stroke="#9c6a12"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CoinIcon({ size = 18, className }: IconProps): JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden className={className}>
      <rect
        x="1.5"
        y="5"
        width="17"
        height="10"
        rx="2"
        fill="#7fb13a"
        stroke="#2b2420"
        strokeWidth="1.3"
      />
      <circle cx="10" cy="10" r="2.6" fill="#f4e9d4" stroke="#2b2420" strokeWidth="1" />
    </svg>
  );
}

export function PhoneIcon({ size = 26, className }: IconProps): JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden className={className}>
      <rect x="6" y="2" width="12" height="20" rx="2.5" fill="#2b2420" />
      <rect x="7.6" y="4.5" width="8.8" height="13.5" rx="1" fill="#bfe3ee" />
      <circle cx="12" cy="20" r="0.9" fill="#f4e9d4" />
    </svg>
  );
}

export function CartIcon({ size = 30, className }: IconProps): JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className={className}>
      <path
        d="M3 6h4l3 15h15l3-11H9"
        fill="none"
        stroke="#2b2420"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="26" r="2.3" fill="#2b2420" />
      <circle cx="23" cy="26" r="2.3" fill="#2b2420" />
    </svg>
  );
}

export function BookIcon({ size = 30, className }: IconProps): JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className={className}>
      <path
        d="M5 6h9a3 3 0 0 1 3 3v18a3 3 0 0 0-3-3H5z"
        fill="#f4e9d4"
        stroke="#2b2420"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M27 6h-9a3 3 0 0 0-3 3v18a3 3 0 0 1 3-3h9z"
        fill="#f4e9d4"
        stroke="#2b2420"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M8 11h5M8 15h5M19 11h5M19 15h5"
        stroke="#9c4a2c"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function BagIcon({ size = 26, className }: IconProps): JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className={className}>
      <path
        d="M7 11h18l-2 17H9z"
        fill="#f4efe2"
        stroke="#2b2420"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M11 11a5 5 0 0 1 10 0" fill="none" stroke="#2b2420" strokeWidth="2" />
    </svg>
  );
}

export function CloseIcon({ size = 20, className }: IconProps): JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden className={className}>
      <path
        d="M5 5l10 10M15 5L5 15"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** The Buku Utang: a small notebook with a pencil. */
export function LedgerIcon({ size = 30, className }: IconProps): JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className={className}>
      <rect
        x="6"
        y="4"
        width="17"
        height="24"
        rx="2"
        fill="#e08a63"
        stroke="#2b2420"
        strokeWidth="2"
      />
      <path d="M10 10h9M10 14h9M10 18h6" stroke="#f4e9d4" strokeWidth="1.8" strokeLinecap="round" />
      <path
        d="M27 8l-6 15-2.5 2 .4-3.2 6-15z"
        fill="#f2b632"
        stroke="#2b2420"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** A bowl of rice, for eating and drinking. */
export function BowlIcon({ size = 24, className }: IconProps): JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className={className}>
      <path d="M7 15a9 6 0 0 1 18 0z" fill="#faf6ee" stroke="#2b2420" strokeWidth="1.8" />
      <path
        d="M4 15h24a12 10 0 0 1-24 0z"
        fill="#2f8f8a"
        stroke="#2b2420"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M11 27h10" stroke="#2b2420" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
