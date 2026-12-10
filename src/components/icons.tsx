import type { SVGProps } from "react";
import type { SocialId } from "@/content/site";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

const base = (size: number, props: IconProps) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  "aria-hidden": true as const,
  focusable: false as const,
  ...props,
});

export function ArrowRightIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg
      {...base(size, props)}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 12h15M13 6l6 6-6 6" />
    </svg>
  );
}

export function ArrowLeftIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg
      {...base(size, props)}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20 12H5M11 6l-6 6 6 6" />
    </svg>
  );
}

export function UserIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...base(size, props)} fill="none" stroke="currentColor" strokeWidth={2}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
    </svg>
  );
}

export function CloseIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg
      {...base(size, props)}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
    >
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

export function MenuIcon({ size = 24, ...props }: IconProps) {
  return (
    <svg
      {...base(size, props)}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
    >
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}

export function PinIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg {...base(size, props)} fill="none" stroke="currentColor" strokeWidth={2}>
      <path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  );
}

export function PhoneIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg {...base(size, props)} fill="none" stroke="currentColor" strokeWidth={2}>
      <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />
    </svg>
  );
}

export function CheckIcon({ size = 32, ...props }: IconProps) {
  return (
    <svg
      {...base(size, props)}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 12l5 5L20 7" />
    </svg>
  );
}

function FacebookIcon({ size = 15, ...props }: IconProps) {
  return (
    <svg {...base(size, props)} fill="currentColor">
      <path d="M14 8h3V4h-3c-2.8 0-5 2.2-5 5v2H7v4h2v7h4v-7h3l1-4h-4V9c0-.6.4-1 1-1z" />
    </svg>
  );
}

function InstagramIcon({ size = 15, ...props }: IconProps) {
  return (
    <svg {...base(size, props)} fill="none" stroke="currentColor" strokeWidth={2}>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
    </svg>
  );
}

function YoutubeIcon({ size = 15, ...props }: IconProps) {
  return (
    <svg {...base(size, props)} fill="currentColor">
      <path d="M22 8.2c-.2-1.6-1.4-2.8-3-3C16.6 5 12 5 12 5s-4.6 0-7 .2c-1.6.2-2.8 1.4-3 3C1.8 9.8 1.8 12 1.8 12s0 2.2.2 3.8c.2 1.6 1.4 2.8 3 3 2.4.2 7 .2 7 .2s4.6 0 7-.2c1.6-.2 2.8-1.4 3-3 .2-1.6.2-3.8.2-3.8s0-2.2-.2-3.8zM10 15V9l5.2 3z" />
    </svg>
  );
}

function TiktokIcon({ size = 15, ...props }: IconProps) {
  return (
    <svg {...base(size, props)} fill="currentColor">
      <path d="M16.5 3c.4 2.3 1.9 3.8 4.2 4v3.3c-1.6 0-3-.5-4.2-1.3v6.2c0 3.5-2.8 5.8-5.8 5.8S5 18.6 5 15.3s2.6-5.9 6.2-5.6v3.4c-1.5-.3-2.8.7-2.8 2.2 0 1.3 1 2.4 2.4 2.4s2.4-1 2.4-2.6V3z" />
    </svg>
  );
}

export function SocialIcon({ id, ...props }: IconProps & { id: SocialId }) {
  switch (id) {
    case "facebook":
      return <FacebookIcon {...props} />;
    case "instagram":
      return <InstagramIcon {...props} />;
    case "youtube":
      return <YoutubeIcon {...props} />;
    case "tiktok":
      return <TiktokIcon {...props} />;
  }
}
