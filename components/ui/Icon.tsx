// Line icons drawn on a 24 px grid
const PATHS = {
  plus: "M12 5v14M5 12h14",
  close: "M18 6 6 18M6 6l12 12",
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM21 21l-4.3-4.3",
  back: "M19 12H5M11 6l-6 6 6 6",
  more: "M12 5.5v.01M12 12v.01M12 18.5v.01",
  sun: "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8",
  moon: "M20.5 14.3A8.5 8.5 0 1 1 9.7 3.5a7 7 0 0 0 10.8 10.8Z",
  sound: "M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4ZM15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11",
  mute: "M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4ZM16 9.5l5 5M21 9.5l-5 5",
  settings: "M4 7h9M19 7h1M4 17h1M11 17h9M16 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM8 19.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
  music: "M9 18V6l11-2v12M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0ZM20 16a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z",
  recentre: "M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7ZM12 2v4M12 18v4M2 12h4M18 12h4",
  menu: "M4 7h16M4 12h16M4 17h10",
  check: "M5 12.5 10 17.5 19.5 7",
  down: "M12 4v11M7 10.5l5 5 5-5M4 20h16",
  up: "M12 20V9M7 13.5l5-5 5 5M4 4h16",
  trash: "M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10.5 11v5.5M13.5 11v5.5",
  pen: "M4 20l1-4.5L16.5 4a2.1 2.1 0 0 1 3 0l.5.5a2.1 2.1 0 0 1 0 3L8.5 19 4 20Z",
  copy: "M9 9h11v11H9zM5 15H4V4h11v1",
  pin: "M9 4h6M10 4v6l-3 3.5V15h10v-1.5L14 10V4M12 15v5.5",
  image: "M4 5h16v14H4zM8.5 10.5v.01M4.5 17l5-4.5 3.5 3 3-2.5 3.5 3",
  eye: "M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12ZM12 14.8a2.8 2.8 0 1 0 0-5.6 2.8 2.8 0 0 0 0 5.6Z",
  book: "M5 4.5A2.5 2.5 0 0 1 7.5 2.5H19v15H7.5A2.5 2.5 0 0 0 5 20ZM5 20a2 2 0 0 0 2.5 1.5H19v-4",
  print: "M7 8V3h10v5M7 17H4V8h16v9h-3M7 14h10v7H7z",
  minus: "M5 12h14",
  fit: "M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5",
  sort: "M4 4h6v6H4zM14 4h6v6h-6zM14 14h6v6h-6zM4 14h6v6H4z",
  chevron: "M9 6l6 6-6 6",
  grip: "M9 6v.01M9 12v.01M9 18v.01M15 6v.01M15 12v.01M15 18v.01",
  expand: "M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7",
  shrink: "M4 14h6v6M20 10h-6V4M14 10l6-6M10 14l-6 6",
  bold: "M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z",
  italic: "M10 5h8M6 19h8M14 5l-4 14",
  underline: "M7 4v7a5 5 0 0 0 10 0V4M5 20h14",
  strike: "M16.5 7A4 4 0 0 0 13 5h-2a3.5 3.5 0 0 0-3 5.5M4 12h16M8 17a4 4 0 0 0 3.5 2h1.5a3.5 3.5 0 0 0 3-5.5",
  code: "M8.5 7 3.5 12l5 5M15.5 7l5 5-5 5",
  quote: "M4 6v12M9 8h11M9 12h11M9 16h7",
  list: "M9 6h11M9 12h11M9 18h11M4.5 6v.01M4.5 12v.01M4.5 18v.01",
  marker: "M9 11l-5 5.5V20h5l4-4M9 11l7-7 5 5-7 7ZM9 11l5 5",
  link: "M10 14a4.5 4.5 0 0 0 6.5 0l3-3A4.6 4.6 0 0 0 13 4.5l-1 1M14 10a4.5 4.5 0 0 0-6.5 0l-3 3a4.6 4.6 0 0 0 6.5 6.5l1-1",
  left: "M4 6h16M4 12h10M4 18h13",
  center: "M4 6h16M7 12h10M5.5 18h13",
  right: "M4 6h16M10 12h10M7 18h13",
  // The seven rooms of the app
  sandbox: "M12 3c0 4-5 6-5 11a5 5 0 0 0 10 0c0-5-5-7-5-11ZM12 13v3",
  "neural-net": "M5.5 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM18.5 13a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM8.5 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM7.3 6.7l9.4 3.6M6 8l2 8M10.2 17l6.8-4.8",
  blueprint: "M4 4h16v16H4zM4 9h16M10 9v11M4 14.5h6",
  typewriter: "M7 9V3h10v6M4 9h16v5H4zM5 14l-1.5 6h17L19 14M8 17h.01M12 17h.01M16 17h.01",
  "editors-desk": "M6.5 16a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM17.5 16a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM10 12c1.2-1 2.8-1 4 0M3 11.5 5 6M21 11.5 19 6",
  lookbook: "M3.5 7h12v13h-12zM8 7V4h12.5v13h-5M5.5 17l3-3.5 2.5 2 2-1.5 2 2",
  timeline: "M3 12h18M6 9v6M10 10.5v3M14 9v6M18 10.5v3M6 9V5M14 15v4",
} as const;

export type IconName = keyof typeof PATHS;

export default function Icon({ name, size = 18, className }: { name: IconName; size?: number; className?: string }) {
  const dots = name === "more" || name === "grip";
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={dots ? 2.6 : 1.7} strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d={PATHS[name]} />
    </svg>
  );
}
