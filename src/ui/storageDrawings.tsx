import React from 'react';

const STROKE = '#6E5C4D';
const OAK = '#D8B890';
const LED = '#FFE3B3';
const GLASS = '#E7F1F6';
const GLASS_LINE = '#7CA2B5';

type Drawing = (color: string, widthM: number) => React.ReactNode;

const glassDisplay =
  (handleX: number): Drawing =>
  (color) => (
    <>
      <rect x="35" y="5" width="26" height="54" fill={color} stroke={STROKE} strokeWidth="1.35" />
      <rect x="38" y="8" width="20" height="33" fill={GLASS} stroke={GLASS_LINE} />
      <path d="M38 16 H58 M38 24.5 H58 M38 33 H58" stroke={GLASS_LINE} />
      <path d="M46 16 V11 H50 V16 M43 24.5 V21 H53 V24.5 M45 41 V36 H51 V41" stroke={STROKE} strokeWidth="1.1" />
      <circle cx="48" cy="30" r="2.4" fill="#C88B57" />
      <path d="M35 44 H61 M35 51.5 H61" stroke={STROKE} strokeOpacity="0.6" />
      <path d={`M${handleX} 27 V33`} stroke={STROKE} strokeWidth="1.6" strokeLinecap="round" />
    </>
  );

/** Drawings for `data/storageCatalog.ts`, keyed by generator. */
export const STORAGE_DRAWINGS: Record<string, Drawing> = {
  ceiling_tv_overhead: (color, widthM) => {
    const doors = Math.max(1, Math.round(widthM / 0.55));
    const w = Math.max(24, Math.min(76, widthM * 40));
    const left = 48 - w / 2;
    return (
      <>
        <path d={`M${left + 4} 26 H${left + w - 4} L${left + w + 2} 46 H${left - 2} Z`} fill={LED} fillOpacity="0.45" />
        <rect x={left} y="8" width={w} height="17" fill={color} stroke={STROKE} strokeWidth="1.35" />
        {Array.from({ length: doors - 1 }, (_, i) => (
          <path key={i} d={`M${left + (w * (i + 1)) / doors} 8 V25`} stroke={STROKE} strokeOpacity="0.6" />
        ))}
        <rect x={left + 3} y="25" width={w - 6} height="2" fill="#F5B95F" />
      </>
    );
  },
  tv_glass_display_left: glassDisplay(56),
  tv_glass_display_right: glassDisplay(40),
  tv_slat_panel: (color) => (
    <>
      <rect x="30" y="6" width="36" height="53" fill="#8A6C4F" stroke={STROKE} strokeWidth="1.2" />
      {Array.from({ length: 8 }, (_, i) => (
        <rect key={i} x={31.2 + i * 4.4} y="6.6" width="2.8" height="51.8" fill={color} />
      ))}
    </>
  ),
  entry_tall_niche: (color) => (
    <>
      <rect x="30" y="4" width="36" height="52" fill={color} stroke={STROKE} strokeWidth="1.35" />
      <rect x="32" y="24" width="32" height="12" fill={LED} stroke={OAK} strokeWidth="1.4" />
      <path d="M48 4 V24 M48 36 V56" stroke={STROKE} strokeOpacity="0.6" />
      <path d="M45.5 17 V21 M50.5 17 V21 M45.5 40 V45 M50.5 40 V45" stroke={STROKE} strokeWidth="1.4" strokeLinecap="round" />
      <path d="M56 36 V31 M56 31 L53 28 M56 31 L59 27" stroke="#7C8E6B" strokeWidth="1.4" strokeLinecap="round" />
      <rect x="36" y="34" width="8" height="2" fill="#8C5A3C" />
      <path d="M31 56 V60 M65 56 V60" stroke={STROKE} strokeWidth="1.5" />
    </>
  ),
  entry_bench: (color) => (
    <>
      <rect x="24" y="16" width="48" height="28" fill={OAK} stroke={STROKE} strokeWidth="1.1" />
      <path d="M30 16 V44 M36 16 V44 M42 16 V44 M48 16 V44 M54 16 V44 M60 16 V44 M66 16 V44" stroke={STROKE} strokeOpacity="0.25" />
      <rect x="24" y="6" width="48" height="10" fill={color} stroke={STROKE} strokeWidth="1.35" />
      <path d="M48 6 V16" stroke={STROKE} strokeOpacity="0.6" />
      <path d="M31 21 H39 L41 38 H29 Z" fill="#C6B39A" stroke={STROKE} strokeWidth="0.9" />
      <path d="M58 24 V21 A3 3 0 0 1 64 21 V24" stroke={STROKE} fill="none" />
      <rect x="56" y="24" width="10" height="9" fill="#F1EADF" stroke={STROKE} strokeWidth="0.9" />
      <rect x="24" y="41" width="48" height="4.5" rx="2" fill="#E4D8C7" stroke={STROKE} strokeWidth="1" />
      <rect x="24" y="45.5" width="48" height="13" fill={color} stroke={STROKE} strokeWidth="1.35" />
      <path d="M48 45.5 V58.5" stroke={STROKE} strokeOpacity="0.6" />
    </>
  ),
  entry_screen_divider: (color) => (
    <>
      <rect x="25" y="5" width="46" height="31" fill="none" stroke={OAK} strokeWidth="2.2" />
      <path d="M30 6 V36 M34 6 V36 M38 6 V36 M42 6 V36 M46 6 V36" stroke={OAK} strokeWidth="1.8" />
      <path d="M51 5 V36 M51 16 H71 M51 26 H71" stroke={OAK} strokeWidth="2" />
      <circle cx="61" cy="12" r="2.8" fill="none" stroke="#B96A42" strokeWidth="1.6" />
      <rect x="56" y="22" width="10" height="3" fill="#A9B49C" />
      <rect x="24" y="36" width="48" height="22" fill={color} stroke={STROKE} strokeWidth="1.35" />
      <path d="M40 36 V58 M56 36 V58" stroke={STROKE} strokeOpacity="0.6" />
    </>
  ),
  entry_slim_flip: (color) => (
    <>
      <path d="M35 24 V17 M35 17 L31 12 M35 17 L39 11" stroke="#7C8E6B" strokeWidth="1.4" strokeLinecap="round" />
      <rect x="54" y="20" width="12" height="4" fill="#C9B7A0" stroke={STROKE} strokeWidth="0.8" />
      <rect x="25" y="24" width="46" height="30" fill={color} stroke={STROKE} strokeWidth="1.35" />
      <rect x="24" y="23" width="48" height="2.6" fill={OAK} stroke={STROKE} strokeWidth="0.8" />
      <path d="M48 26 V54 M25 40 H71" stroke={STROKE} strokeOpacity="0.6" />
      <path d="M29 54 V60 M67 54 V60" stroke={OAK} strokeWidth="2.2" />
    </>
  ),
  entry_arch_display: (color) => (
    <>
      <rect x="33" y="4" width="30" height="55" fill={color} stroke={STROKE} strokeWidth="1.35" />
      <path d="M36.5 37 V18 A11.5 11.5 0 0 1 59.5 18 V37 Z" fill={LED} stroke={OAK} strokeWidth="1.4" />
      <path d="M36.5 19 H59.5 M36.5 28 H59.5" stroke={OAK} strokeWidth="1.5" />
      <circle cx="48" cy="24" r="2.6" fill="none" stroke="#B96A42" strokeWidth="1.5" />
      <path d="M48 19 V14 M43 37 V32 H47 V37 M51 37 V34 H56 V37" stroke={STROKE} strokeWidth="1.1" />
      <path d="M33 40 H63 M48 40 V59" stroke={STROKE} strokeOpacity="0.6" />
      <path d="M45.5 44 V48 M50.5 44 V48" stroke={STROKE} strokeWidth="1.4" strokeLinecap="round" />
    </>
  ),
  entry_console_mirror: (color) => (
    <>
      <circle cx="48" cy="18" r="13" fill={LED} />
      <circle cx="48" cy="18" r="11" fill={GLASS} stroke={OAK} strokeWidth="1.6" />
      <rect x="24" y="36" width="48" height="9" fill={color} stroke={STROKE} strokeWidth="1.35" />
      <rect x="23" y="34.5" width="50" height="2.6" rx="1" fill={OAK} stroke={STROKE} strokeWidth="0.8" />
      <path d="M48 37 V45" stroke={STROKE} strokeOpacity="0.6" />
      <rect x="24" y="55" width="48" height="2.6" rx="1" fill={OAK} stroke={STROKE} strokeWidth="0.8" />
      <path d="M32 55 V52 H40 V55 M56 55 V52 H64 V55" fill="#E9E0D3" stroke={STROKE} strokeWidth="0.9" />
    </>
  ),
};
