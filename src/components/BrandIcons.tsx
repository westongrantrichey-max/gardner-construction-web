import React from "react";

type IconProps = { className?: string; title?: string };

/** QuickBooks: green #2CA01C round badge with the white "qb" mark. */
export const QuickBooksIcon: React.FC<IconProps> = ({ className = "h-10 w-10", title = "QuickBooks" }) => (
  <svg viewBox="0 0 48 48" className={className} role="img" aria-label={title} data-brand-icon="quickbooks">
    <circle cx="24" cy="24" r="24" fill="#2CA01C" />
    {/* q */}
    <path
      fill="#FFFFFF"
      fillRule="evenodd"
      d="M17.6 15.2a8.6 8.6 0 1 0 0 17.2 8.6 8.6 0 0 0 0-17.2zm0 3.7a4.9 4.9 0 1 1 0 9.8 4.9 4.9 0 0 1 0-9.8z"
    />
    <path fill="#FFFFFF" d="M22.6 15.2h3.6v20.2a3.4 3.4 0 0 1-3.6 3.3V15.2z" />
    {/* b */}
    <path fill="#FFFFFF" d="M27.9 9.2h3.6v22.9h-3.6z" />
    <path
      fill="#FFFFFF"
      fillRule="evenodd"
      d="M31.5 15.2a8.6 8.6 0 1 1 0 17.2 8.6 8.6 0 0 1 0-17.2zm0 3.7a4.9 4.9 0 1 0 0 9.8 4.9 4.9 0 0 0 0-9.8z"
    />
  </svg>
);

/** OneDrive: Microsoft blue cloud mark (three overlapping lobes). */
export const OneDriveIcon: React.FC<IconProps> = ({ className = "h-10 w-10", title = "OneDrive" }) => (
  <svg viewBox="0 0 48 48" className={className} role="img" aria-label={title} data-brand-icon="onedrive">
    <defs>
      <clipPath id="onedrive-cloud">
        <circle cx="16" cy="28" r="9" />
        <circle cx="25" cy="20.5" r="11.5" />
        <circle cx="35" cy="27" r="8.5" />
        <rect x="7" y="27" width="36.5" height="10.5" rx="5" />
      </clipPath>
    </defs>
    <g clipPath="url(#onedrive-cloud)">
      <rect x="0" y="0" width="48" height="48" fill="#0364B8" />
      <circle cx="25" cy="20" r="13" fill="#0078D4" />
      <circle cx="36" cy="27" r="10" fill="#1490DF" />
      <path d="M28 24.5 48 31v17H20z" fill="#28A8EA" />
      <path d="M0 31 19 26l9 22H0z" fill="#0078D4" />
    </g>
  </svg>
);

/** Microsoft: four-square logo (#F25022, #7FBA00, #00A4EF, #FFB900). */
export const MicrosoftIcon: React.FC<IconProps> = ({ className = "h-10 w-10", title = "Microsoft" }) => (
  <svg viewBox="0 0 48 48" className={className} role="img" aria-label={title} data-brand-icon="microsoft">
    <rect x="4" y="4" width="18.5" height="18.5" fill="#F25022" />
    <rect x="25.5" y="4" width="18.5" height="18.5" fill="#7FBA00" />
    <rect x="4" y="25.5" width="18.5" height="18.5" fill="#00A4EF" />
    <rect x="25.5" y="25.5" width="18.5" height="18.5" fill="#FFB900" />
  </svg>
);

/** GoHighLevel + ConTex pipeline mark. */
export const GhlConTexIcon: React.FC<IconProps> = ({ className = "h-10 w-10", title = "GoHighLevel and ConTex" }) => (
  <svg viewBox="0 0 48 48" className={className} role="img" aria-label={title} data-brand-icon="ghl-contex">
    <rect x="1" y="1" width="46" height="46" rx="12" fill="#0F1B2D" stroke="#243042" strokeWidth="2" />
    <path d="M12 31V19.5L18 14l6 5.5V31h-4.2v-6.2h-3.6V31H12z" fill="#F2B84B" />
    <path d="M25 31V17.5L31 13l6 4.5V31h-4v-5.4h-4V31h-4z" fill="#38BDF8" />
    <path d="M10 34.5h28" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/** XCLUSIV XV monogram used for the universal XVOS system badge. */
export const XvosMark: React.FC<IconProps> = ({ className = "h-6 w-6", title = "XCLUSIV Construction XVOS" }) => (
  <svg viewBox="0 0 32 32" className={className} role="img" aria-label={title} data-brand-icon="xvos">
    <rect x="0.75" y="0.75" width="30.5" height="30.5" rx="7" fill="#0B0F14" stroke="#D99B26" strokeWidth="1.5" />
    <path d="M7 9h4l3.2 5.2L17.4 9h4l-5.2 7.6L21.6 24h-4l-3.4-5.3L10.8 24h-4l5.4-7.4L7 9z" fill="#F8FAFC" />
    <path d="M22.5 9H26l-3.3 15h-3.4L22.5 9z" fill="#D99B26" />
  </svg>
);
