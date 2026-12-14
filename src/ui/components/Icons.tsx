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

/** A small arrow head; points down, or up when `up` is set. */
export function ChevronIcon({
  size = 16,
  className,
  up = false,
}: IconProps & { readonly up?: boolean }): JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden className={className}>
      <path
        d={up ? 'M3.5 10l4.5-4.5 4.5 4.5' : 'M3.5 6l4.5 4.5 4.5-4.5'}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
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

/** Renovasi: a hammer over a plank. */
export function HammerIcon({ size = 30, className }: IconProps): JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className={className}>
      <rect
        x="4"
        y="22"
        width="24"
        height="5"
        rx="1.5"
        fill="#c79a5b"
        stroke="#2b2420"
        strokeWidth="1.8"
      />
      <path d="M17 9l-8 11" stroke="#7a5236" strokeWidth="3.2" strokeLinecap="round" />
      <path
        d="M13 6.5l7-2.5 4.5 6-3 2.2-3.2-2.7-3 1.3z"
        fill="#5a4d44"
        stroke="#2b2420"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Tagihan: a bill with a stamp. */
export function BillIcon({ size = 30, className }: IconProps): JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className={className}>
      <path
        d="M7 4h18v24l-3-2-3 2-3-2-3 2-3-2-3 2z"
        fill="#faf6ee"
        stroke="#2b2420"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M11 10h10M11 14h10M11 18h5"
        stroke="#5a4d44"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="21" cy="20" r="3" fill="#c4643f" stroke="#2b2420" strokeWidth="1.2" />
    </svg>
  );
}

/** Pesan: a chat bubble. */
export function ChatIcon({ size = 30, className }: IconProps): JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className={className}>
      <path
        d="M5 8a4 4 0 0 1 4-4h14a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H13l-6 5v-5a4 4 0 0 1-2-3.5z"
        fill="#5fb8b2"
        stroke="#2b2420"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <circle cx="11" cy="13" r="1.6" fill="#2b2420" />
      <circle cx="16" cy="13" r="1.6" fill="#2b2420" />
      <circle cx="21" cy="13" r="1.6" fill="#2b2420" />
    </svg>
  );
}

/** Misi: a pennant on a pole. */
export function FlagIcon({ size = 30, className }: IconProps): JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className={className}>
      <path d="M8 29V4" stroke="#2b2420" strokeWidth="2.2" strokeLinecap="round" />
      <path
        d="M9 5h16l-4 5 4 5H9z"
        fill="#f2b632"
        stroke="#2b2420"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Peta: a folded map with a pin. */
export function MapIcon({ size = 30, className }: IconProps): JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className={className}>
      <path
        d="M4 8l7-3 10 3 7-3v19l-7 3-10-3-7 3z"
        fill="#a3cf72"
        stroke="#2b2420"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M11 5v19M21 8v19" stroke="#2b2420" strokeWidth="1.2" />
      <path
        d="M16 10a3.5 3.5 0 0 1 3.5 3.5c0 2.5-3.5 6-3.5 6s-3.5-3.5-3.5-6A3.5 3.5 0 0 1 16 10z"
        fill="#c4643f"
        stroke="#2b2420"
        strokeWidth="1.4"
      />
    </svg>
  );
}

/** A clay celengan (piggy bank). */
export function JarIcon({ size = 30, className }: IconProps): JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className={className}>
      <ellipse cx="16" cy="18" rx="11" ry="9" fill="#e08a63" stroke="#2b2420" strokeWidth="1.8" />
      <path d="M12 9.5h8" stroke="#2b2420" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="11" cy="16" r="1.3" fill="#2b2420" />
      <path d="M8 26l1 2.5M24 26l-1 2.5" stroke="#2b2420" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** QRIS: a small QR square. */
export function QrIcon({ size = 30, className }: IconProps): JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className={className}>
      <rect
        x="3"
        y="3"
        width="26"
        height="26"
        rx="3"
        fill="#faf6ee"
        stroke="#2b2420"
        strokeWidth="1.8"
      />
      <path
        d="M7 7h6v6H7zM19 7h6v6h-6zM7 19h6v6H7zM17 17h3v3h-3zM21 21h4v4h-4zM17 23h2v2h-2zM23 17h2v2h-2z"
        fill="#2b2420"
      />
    </svg>
  );
}

/** Hadiah: a wrapped gift box. */
export function GiftIcon({ size = 30, className }: IconProps): JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className={className}>
      <rect
        x="5"
        y="13"
        width="22"
        height="15"
        rx="2"
        fill="#e08a63"
        stroke="#2b2420"
        strokeWidth="1.8"
      />
      <rect
        x="3.5"
        y="9"
        width="25"
        height="5"
        rx="1.5"
        fill="#c4643f"
        stroke="#2b2420"
        strokeWidth="1.8"
      />
      <path d="M16 9v19" stroke="#f2b632" strokeWidth="3.2" />
      <path
        d="M16 9c-2-4-7-5-7-2s4 2 7 2zM16 9c2-4 7-5 7-2s-4 2-7 2z"
        fill="#f2b632"
        stroke="#2b2420"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Adu Laris: a trophy cup. */
export function TrophyIcon({ size = 30, className }: IconProps): JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className={className}>
      <path
        d="M9 5h14v7a7 7 0 0 1-14 0z"
        fill="#f2b632"
        stroke="#2b2420"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M9 7H5a4 4 0 0 0 5 6M23 7h4a4 4 0 0 1-5 6"
        fill="none"
        stroke="#2b2420"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path d="M16 19v5" stroke="#2b2420" strokeWidth="2.2" />
      <rect
        x="10"
        y="24"
        width="12"
        height="4"
        rx="1"
        fill="#c4643f"
        stroke="#2b2420"
        strokeWidth="1.8"
      />
    </svg>
  );
}

/** A fish, for the pantry and the fishing card. */
export function FishIcon({ size = 30, className }: IconProps): JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className={className}>
      <path
        d="M4 16c4-6 13-8 19-2l5-4v12l-5-4c-6 6-15 4-19-2z"
        fill="#5fb8b2"
        stroke="#2b2420"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <circle cx="10" cy="15" r="1.4" fill="#2b2420" />
    </svg>
  );
}

export function PauseIcon({ size = 22, className }: IconProps): JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden className={className}>
      <rect x="4.5" y="3.5" width="4" height="13" rx="1.4" fill="#f4e9d4" />
      <rect x="11.5" y="3.5" width="4" height="13" rx="1.4" fill="#f4e9d4" />
    </svg>
  );
}

export function GearIcon({ size = 30, className }: IconProps): JSX.Element {
  const teeth = Array.from({ length: 8 }, (_, i) => i * 45);
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className={className}>
      {teeth.map((angle) => (
        <rect
          key={angle}
          x="13.5"
          y="2.5"
          width="5"
          height="7"
          rx="1.2"
          fill="#5a4d44"
          stroke="#2b2420"
          strokeWidth="1.2"
          transform={`rotate(${angle} 16 16)`}
        />
      ))}
      <circle cx="16" cy="16" r="9.5" fill="#5a4d44" stroke="#2b2420" strokeWidth="1.4" />
      <circle cx="16" cy="16" r="4" fill="#f4e9d4" stroke="#2b2420" strokeWidth="1.2" />
    </svg>
  );
}
