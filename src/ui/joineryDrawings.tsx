import React from 'react';

const STROKE = '#6E5C4D';
const OAK = '#D8B890';
const LED = '#FFE3B3';
const GLASS = '#E7F1F6';
const GLASS_LINE = '#7CA2B5';
const IRON = '#4A3D33';

type Drawing = (color: string, widthM: number) => React.ReactNode;

const Box: React.FC<{ x: number; y: number; w: number; h: number; fill: string; line?: number }> = ({
  x,
  y,
  w,
  h,
  fill,
  line = 1.35,
}) => <rect x={x} y={y} width={w} height={h} fill={fill} stroke={STROKE} strokeWidth={line} />;

const Lines: React.FC<{ d: string }> = ({ d }) => <path d={d} stroke={STROKE} strokeOpacity="0.6" />;

/** A table seen slightly from above, coming out of the cabinet to the right */
const Table: React.FC<{ x: number; y: number; to: number; seams?: number[] }> = ({ x, y, to, seams = [] }) => (
  <>
    <path d={`M${to - 3} ${y + 2} V59`} stroke={STROKE} strokeWidth="2.2" strokeLinecap="round" />
    <rect x={x} y={y} width={to - x} height="3.4" rx="1" fill={OAK} stroke={STROKE} strokeWidth="1" />
    {seams.map((s) => (
      <path key={s} d={`M${s} ${y} V${y + 3.4}`} stroke={STROKE} strokeWidth="0.9" />
    ))}
  </>
);

const Books: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <path d={`M${x} ${y} V${y - 6} M${x + 2.6} ${y} V${y - 7} M${x + 5.2} ${y} V${y - 5.5}`} stroke="#B9795A" strokeWidth="2" />
);

const Desk: React.FC<{ x: number; w: number; color: string }> = ({ x, w, color }) => (
  <>
    <path d={`M${x + 1.2} 44 V59 M${x + w - 1.2} 44 V59`} stroke={STROKE} strokeWidth="2.4" />
    <Box x={x + w / 2 - 9} y={45} w={18} h={3.6} fill={color} line={0.9} />
    <rect x={x} y="42" width={w} height="3" rx="0.8" fill={OAK} stroke={STROKE} strokeWidth="1" />
    <path d={`M${x + w / 2 - 6} 41.5 L${x + w / 2 - 5} 34.5 H${x + w / 2 + 5} L${x + w / 2 + 6} 41.5 Z`} fill="#3C3630" />
  </>
);

/** Drawings for `data/joineryCatalog.ts`, keyed by generator. */
export const JOINERY_DRAWINGS: Record<string, Drawing> = {
  table_fold_tall: (color) => (
    <>
      <Box x={20} y={4} w={26} h={55} fill={color} />
      <Box x={22.5} y={15} w={21} h={26} fill={LED} line={1} />
      <Lines d="M22.5 23.5 H43.5 M22.5 32 H43.5 M33 4 V15 M33 42 V59" />
      <path d="M26 41 V37 H31 V41 M36 32 V28 H40 V32" stroke={STROKE} />
      <Table x={44} y={41} to={80} />
    </>
  ),
  table_pull_tall: (color) => (
    <>
      <Box x={14} y={4} w={34} h={55} fill={color} />
      <Box x={16} y={23} w={30} h={13} fill={LED} line={1} />
      <Lines d="M25 4 V23 M37 4 V23 M14 39 H48 M14 46 H48 M14 52.5 H48" />
      <path d="M20 36 V29 H27 V36 M39 36 V31 M39 31 L36 28 M39 31 L42 27" stroke={STROKE} strokeWidth="1.1" />
      <Table x={46} y={42} to={84} seams={[58, 71]} />
    </>
  ),
  table_slim_tall: (color) => (
    <>
      <Box x={24} y={4} w={18} h={55} fill={color} />
      <Box x={26} y={22} w={14} h={19} fill={LED} line={1} />
      <Lines d="M26 31.5 H40 M33 4 V22 M33 43 V59" />
      <Table x={40} y={41} to={78} seams={[59]} />
    </>
  ),
  table_pull_low: (color) => (
    <>
      <path d="M36 34 V28 M36 28 L33 24 M36 28 L39 23" stroke="#7C8E6B" strokeWidth="1.4" strokeLinecap="round" />
      <Box x={17} y={27} w={8} h={7} fill="#EFE6D8" line={1} />
      <Box x={12} y={36} w={36} h={23} fill={color} />
      <Box x={11} y={34} w={38} h={2.6} fill={OAK} line={0.9} />
      <Lines d="M12 41 H48 M12 47 H48 M12 53 H48 M30 36 V41" />
      <Table x={46} y={42} to={84} seams={[58, 71]} />
    </>
  ),
  table_slim_low: (color) => (
    <>
      <Box x={22} y={36} w={20} h={23} fill={color} />
      <Box x={21} y={34} w={22} h={2.6} fill={OAK} line={0.9} />
      <Books x={27} y={33.5} />
      <Lines d="M22 41 H42 M32 41 V59" />
      <Table x={40} y={41} to={78} seams={[59]} />
    </>
  ),
  table_butterfly: (color) => (
    <>
      <path d="M17 38 V57 M79 38 V57" stroke={STROKE} strokeWidth="2.2" strokeLinecap="round" />
      <Box x={39} y={38} w={18} h={18} fill={color} />
      <Lines d="M39 44 H57 M39 50 H57" />
      <path d="M46 41 H50 M46 47 H50 M46 53 H50" stroke={STROKE} strokeWidth="1.2" />
      <rect x="12" y="34.5" width="72" height="3.6" rx="1" fill={color} stroke={STROKE} strokeWidth="1.1" />
      <path d="M38 34.5 V38 M58 34.5 V38" stroke={STROKE} />
      <circle cx="42.5" cy="58" r="1.9" fill={STROKE} />
      <circle cx="53.5" cy="58" r="1.9" fill={STROKE} />
    </>
  ),
  shelf_open: (color, widthM) =>
    widthM > 1 ? (
      <>
        <Box x={24} y={26} w={48} h={33} fill="#FBF8F3" line={2.4} />
        <path d="M24 37 H72 M24 48 H72 M48 26 V59" stroke={color} strokeWidth="2.4" />
        <Lines d="M24 38.4 H72 M24 49.4 H72" />
        <Books x={29} y={36} />
        <Books x={56} y={47} />
        <Box x={29} y={51} w={13} h={6} fill="#C9B7A0" line={0.9} />
      </>
    ) : (
      <>
        <Box x={33} y={4} w={30} h={55} fill="#FBF8F3" line={2.4} />
        <path d="M33 13 H63 M33 22 H63 M33 31 H63 M33 40 H63 M33 49 H63" stroke={color} strokeWidth="2.4" />
        <Lines d="M33 14.4 H63 M33 23.4 H63 M33 32.4 H63 M33 41.4 H63 M33 50.4 H63" />
        <Books x={38} y={21} />
        <Books x={51} y={39} />
        <Books x={39} y={48} />
      </>
    ),
  shelf_doors: (color) => (
    <>
      <Box x={32} y={6} w={32} h={34} fill={LED} line={1.6} />
      <path d="M32 14.5 H64 M32 23 H64 M32 31.5 H64" stroke={OAK} strokeWidth="2" />
      <Books x={37} y={22} />
      <Books x={52} y={39} />
      <circle cx="56" cy="28" r="2.4" fill="none" stroke="#B96A42" strokeWidth="1.5" />
      <Box x={32} y={40} w={32} h={19} fill={color} />
      <Lines d="M48 40 V59" />
      <path d="M45.5 45 V50 M50.5 45 V50" stroke={STROKE} strokeWidth="1.4" strokeLinecap="round" />
    </>
  ),
  shelf_glass: (color) => (
    <>
      <Box x={32} y={7} w={32} h={52} fill={color} />
      <rect x="35" y="10" width="11.5" height="46" fill={GLASS} stroke={GLASS_LINE} />
      <rect x="49.5" y="10" width="11.5" height="46" fill={GLASS} stroke={GLASS_LINE} />
      <path d="M35 19 H46.5 M49.5 19 H61 M35 28 H46.5 M49.5 28 H61 M35 37 H46.5 M49.5 37 H61 M35 46 H46.5 M49.5 46 H61" stroke={OAK} strokeWidth="1.5" />
      <path d="M38 28 V23 H43 V28 M52 46 V41 H57 V46" stroke={STROKE} strokeWidth="1.1" />
    </>
  ),
  shelf_metal: (color) => (
    <>
      <path d="M30 8 V60 M66 8 V60" stroke={IRON} strokeWidth="2" />
      {[9, 21, 33, 45, 56].map((y) => (
        <Box key={y} x={30} y={y} w={36} h={2.4} fill={color} line={0.9} />
      ))}
      <Books x={35} y={32} />
      <Box x={50} y={39} w={11} h={5.6} fill="#C9B7A0" line={0.9} />
      <Books x={52} y={20.5} />
    </>
  ),
  ceiling_shelf: (color) => (
    <>
      <path d="M24 34 H72 L78 50 H18 Z" fill={LED} fillOpacity="0.45" />
      <Box x={22} y={8} w={52} h={25} fill="#FBF8F3" line={2} />
      <path d="M22 20.5 H74 M48 8 V33" stroke={color} strokeWidth="2.4" />
      <Lines d="M22 21.9 H74" />
      <Books x={28} y={19} />
      <Books x={56} y={32} />
      <rect x="25" y="33.6" width="46" height="1.8" fill="#F5B95F" />
    </>
  ),
  desk_bridge: (color) => (
    <>
      <Box x={24} y={24} w={48} h={18} fill={OAK} line={1} />
      <path d="M30 28 H66 M30 32 H66 M30 36 H66" stroke={STROKE} strokeOpacity="0.55" strokeWidth="1.3" strokeDasharray="0.1 4" strokeLinecap="round" />
      <Box x={24} y={4} w={48} h={20} fill={color} />
      <Lines d="M40 4 V24 M56 4 V24" />
      <rect x="27" y="24" width="42" height="1.8" fill="#F5B95F" />
      <Desk x={22} w={52} color={color} />
    </>
  ),
  desk_shelves: (color) => (
    <>
      <Box x={24} y={14} w={48} h={28} fill="#FBF8F3" line={1.2} />
      <path d="M24 22 H72 M24 30 H72" stroke={OAK} strokeWidth="2" />
      <Books x={30} y={21} />
      <Books x={56} y={29} />
      <Box x={24} y={4} w={48} h={10} fill={color} />
      <Lines d="M40 4 V14 M56 4 V14" />
      <Desk x={22} w={52} color={color} />
    </>
  ),
  desk_tower: (color) => (
    <>
      <Box x={16} y={4} w={46} h={20} fill={color} />
      <Lines d="M31 4 V24 M46 4 V24" />
      <rect x="19" y="24" width="40" height="1.8" fill="#F5B95F" />
      <Desk x={14} w={48} color={color} />
      <Box x={62} y={4} w={18} h={55} fill={color} />
      <Box x={64} y={6} w={14} h={34} fill={LED} line={0.9} />
      <path d="M64 14.5 H78 M64 23 H78 M64 31.5 H78" stroke={OAK} strokeWidth="1.8" />
      <Books x={67} y={22} />
      <Books x={68} y={39} />
    </>
  ),
  desk_fold: (color) => (
    <>
      <Box x={24} y={4} w={30} h={55} fill={color} />
      <Box x={26.5} y={25} w={25} h={17} fill={LED} line={1} />
      <Lines d="M26.5 33.5 H51.5 M39 4 V25 M39 45 V59" />
      <Books x={30} y={33} />
      <path d="M51 34 L66 42" stroke={STROKE} strokeWidth="1.2" />
      <rect x="51" y="42" width="24" height="3" rx="1" fill={OAK} stroke={STROKE} strokeWidth="1" />
    </>
  ),
  desk_hutch: (color) => (
    <>
      <Box x={25} y={13} w={46} h={16} fill="#FBF8F3" line={1.2} />
      <Box x={25} y={13} w={23} h={16} fill={color} />
      <path d="M48 21 H71" stroke={OAK} strokeWidth="1.8" />
      <Books x={53} y={20} />
      <path d="M26 29 V42 M70 29 V42" stroke={STROKE} strokeWidth="1.6" />
      <Desk x={22} w={52} color={color} />
    </>
  ),
};
