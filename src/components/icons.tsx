import type { SVGProps } from "react";

function Icon({ children, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

type Props = SVGProps<SVGSVGElement>;

export const DownloadIcon = (p: Props) => (
  <Icon {...p}>
    <path d="M8 2v8.5M4.5 7.5 8 11l3.5-3.5M2.5 13.5h11" />
  </Icon>
);

export const CloseIcon = (p: Props) => (
  <Icon {...p}>
    <path d="m4 4 8 8M12 4l-8 8" />
  </Icon>
);

export const ArrowUpIcon = (p: Props) => (
  <Icon {...p}>
    <path d="M8 13V3M4 7l4-4 4 4" />
  </Icon>
);

export const ArrowDownIcon = (p: Props) => (
  <Icon {...p}>
    <path d="M8 3v10M4 9l4 4 4-4" />
  </Icon>
);

export const GripIcon = (p: Props) => (
  <Icon {...p} strokeWidth="2.2">
    <path d="M6 4h.01M10 4h.01M6 8h.01M10 8h.01M6 12h.01M10 12h.01" />
  </Icon>
);

export const CopyIcon = (p: Props) => (
  <Icon {...p}>
    <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
    <path d="M10.5 5.5v-2a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2" />
  </Icon>
);

export const UndoIcon = (p: Props) => (
  <Icon {...p}>
    <path d="M5.5 3 2.5 6l3 3" />
    <path d="M2.5 6h7a4 4 0 0 1 0 8h-3" />
  </Icon>
);

export const RedoIcon = (p: Props) => (
  <Icon {...p}>
    <path d="m10.5 3 3 3-3 3" />
    <path d="M13.5 6h-7a4 4 0 0 0 0 8h3" />
  </Icon>
);

export const SwapIcon = (p: Props) => (
  <Icon {...p}>
    <path d="M2.5 5.5h11M10.5 2.5l3 3-3 3M13.5 10.5h-11M5.5 7.5l-3 3 3 3" />
  </Icon>
);

export const CheckIcon = (p: Props) => (
  <Icon {...p}>
    <path d="m3 8.5 3.2 3.2L13 4.8" />
  </Icon>
);

export const SunIcon = (p: Props) => (
  <Icon {...p}>
    <circle cx="8" cy="8" r="2.8" />
    <path d="M8 1.5v1.4M8 13.1v1.4M1.5 8h1.4M13.1 8h1.4M3.4 3.4l1 1M11.6 11.6l1 1M12.6 3.4l-1 1M4.4 11.6l-1 1" />
  </Icon>
);

export const MoonIcon = (p: Props) => (
  <Icon {...p}>
    <path d="M13.5 9.6A5.6 5.6 0 0 1 6.4 2.5a5.6 5.6 0 1 0 7.1 7.1Z" />
  </Icon>
);

/** An upload arrow that is struck through: nothing leaves the device. */
export const NoUploadIcon = (p: Props) => (
  <Icon {...p}>
    <path d="M8 11V4.5M5.2 7 8 4.2 10.8 7M3 13h10" />
    <path d="m2.5 2.5 11 11" />
  </Icon>
);

/** The site mark: an envelope window with a seal dot. */
export function Mark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect width="32" height="32" rx="7" fill="var(--primary)" />
      <path d="M-2 10 10-2M-2 20 20-2M-2 30 30-2M8 34 34 8M18 34 34 18" stroke="var(--on-primary)" strokeOpacity="0.28" strokeWidth="1.5" />
      <rect x="6" y="10" width="20" height="12" rx="2.5" fill="var(--on-primary)" />
      <circle cx="11.5" cy="16" r="2.5" fill="var(--seal)" />
      <path d="M16.5 16h6" stroke="var(--primary)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
