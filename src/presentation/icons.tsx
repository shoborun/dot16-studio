import type { ReactElement } from 'react';

const P: Record<string, ReactElement> = {
  undo: <><path d="M9 14L4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" /></>,
  redo: <><path d="M15 14l5-5-5-5" /><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13" /></>,
  pen: <path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />,
  eraser: <><path d="m7 21-4.3-4.3a2 2 0 0 1 0-2.8l9.6-9.6a2 2 0 0 1 2.8 0l5.2 5.2a2 2 0 0 1 0 2.8L12 21H7Z" /><path d="M22 21H7" /></>,
  bucket: <><path d="m19 11-8-8-8.6 8.6a2 2 0 0 0 0 2.8l5.2 5.2a2 2 0 0 0 2.8 0L19 11Z" /><path d="M20 14c0 2 2 3 2 5a2 2 0 1 1-4 0c0-2 2-3 2-5Z" /></>,
  eyedropper: <path d="m2 22 1-1h3l9-9M3 21v-3l9-9M15 6l3 3M14 4l6 6a2.1 2.1 0 0 0 0-3l-3-3a2.1 2.1 0 0 0-3 0Z" />,
  line: <><path d="M5 19 19 5" /><circle cx="5" cy="19" r="1.5" /><circle cx="19" cy="5" r="1.5" /></>,
  rect: <rect x="4" y="5" width="16" height="14" rx="1" />,
  rectFill: <rect x="4" y="5" width="16" height="14" rx="1" fill="currentColor" />,
  select: <path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4" />,
  mirrorH: <path d="M12 3v18M8 7l-4 5 4 5M16 7l4 5-4 5" />,
  mirrorV: <path d="M3 12h18M7 8l5-4 5 4M7 16l5 4 5-4" />,
  flipH: <path d="M8 7l-5 5 5 5V7zM16 7l5 5-5 5V7z" />,
  flipV: <path d="M7 8l5-5 5 5H7zM7 16l5 5 5-5H7z" />,
  arrowLeft: <path d="M19 12H5M11 6l-6 6 6 6" />,
  arrowRight: <path d="M5 12h14M13 6l6 6-6 6" />,
  arrowUp: <path d="M12 19V5M6 11l6-6 6 6" />,
  arrowDown: <path d="M12 5v14M6 13l6 6 6-6" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  duplicate: <><rect x="9" y="9" width="11" height="11" rx="1" /><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" /></>,
  merge: <path d="M12 4v12M8 12l4 4 4-4M5 20h14" />,
  trash: <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" />,
  eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" /></>,
  eyeOff: <path d="M17.9 17.9A10 10 0 0 1 12 19c-6.5 0-10-7-10-7a18 18 0 0 1 4.2-4.8M9.9 4.2A10 10 0 0 1 12 4c6.5 0 10 7 10 7a18 18 0 0 1-2.5 3.4M2 2l20 20" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  grip: <><circle cx="9" cy="6" r="1" /><circle cx="15" cy="6" r="1" /><circle cx="9" cy="12" r="1" /><circle cx="15" cy="12" r="1" /><circle cx="9" cy="18" r="1" /><circle cx="15" cy="18" r="1" /></>,
  check: <path d="M5 12l5 5 9-10" />,
  image: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="2" /><path d="m21 16-5-5-9 9" /></>,
  fileNew: <><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" /><path d="M14 3v5h5M12 11v6M9 14h6" /></>,
  folder: <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />,
  save: <><path d="M5 3h11l5 5v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" /><path d="M7 3v5h8V3M7 21v-7h10v7" /></>,
  export: <><path d="M12 3v12M7 10l5 5 5-5" /><path d="M5 21h14" /></>,
  reset: <><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /></>,
  cut: <><circle cx="6" cy="6" r="3" /><circle cx="6" cy="18" r="3" /><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12" /></>,
  copy: <><rect x="9" y="9" width="12" height="12" rx="2" /><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" /></>,
  paste: <><rect x="6" y="4" width="12" height="17" rx="2" /><path d="M9 4V3h6v1M9 10h6M9 14h4" /></>,
  deselect: <><path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4" /><path d="m9 9 6 6M15 9l-6 6" /></>,
  clear: <><rect x="4" y="4" width="16" height="16" rx="2" /><path d="m4 20 16-16" /></>,
  sliders: <path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M14 4v4M8 10v4M16 16v4" />,
  sparkle: <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8ZM19 17l.7 1.8 1.8.7-1.8.7L19 22l-.7-1.8-1.8-.7 1.8-.7Z" />,
  gradient: <><path d="M12 2 4 9l8 13 8-13Z" /><path d="M4 9h16M9 9l3 13 3-13M8 2.8 9 9M16 2.8 15 9" /></>,
  contrast: <><circle cx="12" cy="12" r="9" /><path d="M12 3v18a9 9 0 0 0 0-18Z" fill="currentColor" /></>,
  invert: <><circle cx="12" cy="12" r="9" /><path d="M12 3a9 9 0 0 1 0 18M7 12h10" /></>,
  grid: <><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M9 3v18M15 3v18M3 9h18M3 15h18" /></>,
  guide: <><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M12 3v18M3 12h18" strokeDasharray="2 2" /></>,
  keyboard: <><rect x="2" y="6" width="20" height="12" rx="2" /><path d="M6 10h0M10 10h0M14 10h0M18 10h0M7 14h10" /></>,
  palette: <><path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.5-.8 1.5-1.6 0-.9-.7-1.4-.7-2.3 0-1 .8-1.6 1.8-1.6H17a4 4 0 0 0 4-4c0-4.7-4-8.5-9-8.5Z" /><circle cx="7.5" cy="11" r="1" /><circle cx="10" cy="7" r="1" /><circle cx="15" cy="7.5" r="1" /></>,
  move: <path d="M6 3v15l4-4 3 7 2.5-1-3-7H18Z" />,
  rotateCW: <><path d="M20 12a8 8 0 1 1-3-6.2" /><path d="M20 4v5h-5" /></>,
  rotateCCW: <><path d="M4 12a8 8 0 1 0 3-6.2" /><path d="M4 4v5h5" /></>,
  layers: <><path d="m12 3 9 5-9 5-9-5Z" /><path d="m3 13 9 5 9-5" /></>,
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  swap: <path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7" />,
  fit: <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />,
  checker: <><rect x="4" y="4" width="16" height="16" /><path d="M4 4h8v8H4zM12 12h8v8h-8z" fill="currentColor" /></>,
  squareOutline: <rect x="5" y="5" width="14" height="14" />,
  squareFill: <rect x="5" y="5" width="14" height="14" fill="currentColor" />,
  tile: <><rect x="3" y="3" width="18" height="18" /><path d="M9 3v18M15 3v18M3 9h18M3 15h18" /></>,
  chevronDown: <path d="m6 9 6 6 6-6" />,
  chevronRight: <path d="m9 6 6 6-6 6" />,
  addTo: <><rect x="3" y="3" width="13" height="13" /><path d="M20 10v10H10M9.5 6.5v6M6.5 9.5h6" /></>,
  swatch: <rect x="5" y="5" width="14" height="14" fill="currentColor" />
};

export type IconName = keyof typeof P;

export function Icon({ name, size = 14 }: { name: IconName; size?: number }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      {P[name]}
    </svg>
  );
}
