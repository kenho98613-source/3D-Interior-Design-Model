import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CornerDownRight,
  DoorOpen,
  Lock,
  MoveHorizontal,
  Plus,
  RotateCcw,
  RotateCw,
  Trash2,
  X,
} from 'lucide-react';
import { DOOR_STYLES, doorStyleOf, type DoorStyle } from '../data/doorStyles';
import {
  addDoor,
  addReturnWall,
  addWall,
  canHaveDoor,
  closeWallGaps,
  endGaps,
  JAMB_M,
  maxDoorWidth,
  MIN_DOOR_M,
  moveWall,
  removePart,
  setDoor,
  setDoorWidth,
  setFixedDoorLeaf,
  setWallKind,
  sideClearances,
  turnWall,
} from '../interior/edit';
import { doorFrame, HALL, spanOf, thicknessOf } from '../interior/geometry';
import { doorIssues, footprintsOf, shortDoorName, wallIssues } from '../interior/issues';
import { partitionDoorId } from '../interior/livePlan';
import {
  INITIAL_INTERIOR,
  useModelStore,
  usePlan,
} from '../store/useModelStore';
import type { DoorLeaf, DoorOpening, InteriorLayout, PartitionWall } from '../types/model';
import { SizeRow } from './SizeControls';
import { useViewEnds, type ViewEnd } from './useViewEnds';

const toMm = (m: number) => Math.round(m * 1000);
const fmt = (m: number) => toMm(m).toLocaleString('en-US');

const CARD = 'rounded-xl border border-[#E6DDD1] bg-white/85 p-2.5';
const BUTTON =
  'flex items-center justify-center gap-1.5 rounded-xl border border-[#E6DDD1] bg-white/90 px-2 py-2 text-[11px] font-semibold text-cream-espresso transition hover:border-cream-caramel hover:bg-[#FCF8F2] disabled:cursor-not-allowed disabled:opacity-45';

const ARROWS = { left: ArrowLeft, right: ArrowRight, up: ArrowUp, down: ArrowDown };

const Arrow: React.FC<{ to: ViewEnd; className: string }> = ({ to, className }) => {
  const Icon = ARROWS[to.arrow];
  return <Icon className={className} />;
};

/** Apply an edit as one undo step */
const commit = (edit: (interior: InteriorLayout) => InteriorLayout) => {
  const { interior, setInterior } = useModelStore.getState();
  setInterior(edit(interior), true);
};

/**
 * Apply a slider's or number field's stream of edits, with one undo step per gesture. Each edit
 * starts from the layout before the gesture, so walls and doors it only passes stay as they were.
 */
function useGesture() {
  const gestureRef = useRef<{ before: InteriorLayout; last: InteriorLayout } | null>(null);
  return {
    change: (edit: (interior: InteriorLayout) => InteriorLayout) => {
      const { interior, setInterior } = useModelStore.getState();
      // Something else, such as undo, changed the walls meanwhile: start afresh
      const current = gestureRef.current?.last === interior ? gestureRef.current : null;
      const before = current?.before ?? interior;
      const next = edit(before);
      if (next === interior) return;
      setInterior(next, !current);
      gestureRef.current = { before, last: next };
    },
    end: () => {
      gestureRef.current = null;
    },
  };
}

/** The selected wall or door as it is now, or null */
function useSelected():
  | { type: 'wall'; wall: PartitionWall }
  | { type: 'door'; door: DoorOpening; wall: PartitionWall | null }
  | null {
  const part = useModelStore((s) => s.selectedPart);
  const partitions = useModelStore((s) => s.interior.partitions);
  const plan = usePlan();
  if (!part) return null;
  if (part.type === 'wall') {
    const wall = partitions.find((w) => w.id === part.id);
    return wall ? { type: 'wall', wall } : null;
  }
  const door = plan.doors.find((d) => d.id === part.id);
  return door?.leaf
    ? { type: 'door', door, wall: partitions.find((w) => w.id === door.wallId) ?? null }
    : null;
}

/** Name of the selected wall or door, or null when none is selected */
export function usePartTitle(): string | null {
  const selected = useSelected();
  if (!selected) return null;
  return selected.type === 'wall' ? selected.wall.label : shortDoorName(selected.door);
}

const Choice: React.FC<{
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}> = ({ active, onClick, children }) => (
  <button
    type="button"
    aria-pressed={active}
    onClick={onClick}
    style={{ touchAction: 'manipulation' }}
    className={`flex min-w-0 flex-1 items-center justify-center gap-1 rounded-lg border px-1.5 py-1.5 text-[11px] font-semibold transition ${
      active
        ? 'border-cream-caramel bg-[#F4EAD8] text-cream-espresso'
        : 'border-[#E6DDD1] bg-[#FAF7F2] text-cream-taupe hover:border-cream-oak'
    }`}
  >
    {children}
  </button>
);

const Issues: React.FC<{ items: readonly string[] }> = ({ items }) =>
  items.length === 0 ? null : (
    <ul className="space-y-1 rounded-xl border border-amber-300/80 bg-[#FFF8EB] p-2.5 text-[11px] leading-snug text-amber-950">
      {items.map((text) => (
        <li key={text} className="flex gap-1.5">
          <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-amber-700" />
          <span>{text}</span>
        </li>
      ))}
    </ul>
  );

const Header: React.FC<{ title: string; note: string }> = ({ title, note }) => (
  <div className="flex items-start justify-between gap-2 rounded-xl border border-[#E6DDD1] bg-white/90 p-2.5">
    <div className="min-w-0">
      <h3 className="truncate text-xs font-bold text-cream-espresso">{title}</h3>
      <p className="mt-0.5 text-[10.5px] tabular-nums text-cream-taupe">{note}</p>
    </div>
    <button
      type="button"
      onClick={() => useModelStore.getState().selectPart(null)}
      aria-label="取消選取"
      title="取消選取"
      className="rounded-full p-1 text-cream-taupe hover:bg-[#F5EFE6]"
    >
      <X className="h-3.5 w-3.5" />
    </button>
  </div>
);

const DeleteButton: React.FC<{ label: string }> = ({ label }) => (
  <button
    type="button"
    onClick={() => {
      const { selectedPart, selectPart } = useModelStore.getState();
      if (!selectedPart) return;
      commit((i) => removePart(i, selectedPart));
      selectPart(null);
    }}
    style={{ touchAction: 'manipulation' }}
    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-red-200/90 bg-red-50/75 py-2 text-[11px] font-semibold text-red-700 transition hover:bg-red-100/80"
  >
    <Trash2 className="h-3.5 w-3.5" />
    {label}
  </button>
);

const useFootprints = () => {
  const furniture = useModelStore((s) => s.furniture);
  const items = useModelStore((s) => s.catalogItems);
  return useMemo(() => footprintsOf(furniture, items), [furniture, items]);
};

const WallPanel: React.FC<{ wall: PartitionWall }> = ({ wall }) => {
  const interior = useModelStore((s) => s.interior);
  const selectPart = useModelStore((s) => s.selectPart);
  const footprints = useFootprints();
  const gesture = useGesture();
  const { axis, from, to, at } = spanOf(wall);
  const half = thicknessOf(wall) / 2;
  const [min, max] = axis === 'x' ? [HALL.minZ, HALL.maxZ] : [HALL.minX, HALL.maxX];
  const { low, high } = sideClearances(interior, wall);
  const gaps = endGaps(interior, wall);
  const view = useViewEnds();
  const names = view(axis);
  const sides = view(axis === 'x' ? 'z' : 'x');
  const corners = (['start', 'end'] as const).flatMap((end) => {
    const made = gaps[end] > 0.004 ? addReturnWall(interior, wall.id, end) : null;
    return made ? [{ end, made }] : [];
  });

  return (
    <div className="space-y-3">
      <Header title={wall.label} note={`長 ${fmt(to - from)} mm · 厚 ${fmt(half * 2)} mm`} />
      <Issues items={wallIssues(interior, wall, footprints, { start: names.start.name, end: names.end.name })} />

      <section className={CARD} aria-label="牆身位置">
        <SizeRow
          key={wall.id}
          label={axis === 'x' ? '離北面主力牆（牆中線）' : '離左邊外牆（牆中線）'}
          valueMm={toMm(at)}
          minMm={toMm(min + half)}
          maxMm={toMm(max - half)}
          disabled={false}
          mirrored={sides.mirrored}
          onChange={(mm) => gesture.change((i) => moveWall(i, wall.id, mm / 1000))}
          onGestureEnd={gesture.end}
        />
        <div className="mt-2 grid grid-cols-2 gap-2 text-[11px] text-cream-taupe">
          <span className="flex items-center gap-1">
            <Arrow to={sides.start} className="h-3 w-3 text-cream-caramel" />
            淨 <b className="font-mono text-cream-espresso">{fmt(low)}</b> mm
          </span>
          <span className="flex items-center gap-1">
            <Arrow to={sides.end} className="h-3 w-3 text-cream-caramel" />
            淨 <b className="font-mono text-cream-espresso">{fmt(high)}</b> mm
          </span>
        </div>
        <p className="mt-2 text-[10.5px] leading-relaxed text-cream-taupe">
          可以直接喺畫面拖牆；拖兩端圓點改長短。門會跟住牆走。
        </p>
      </section>

      <section className={CARD}>
        <h4 className="mb-1.5 text-[11px] font-semibold text-cream-espresso">間隔款式</h4>
        <div className="flex gap-1.5">
          <Choice active={wall.kind === 'solid'} onClick={() => commit((i) => setWallKind(i, wall.id, 'solid'))}>
            實牆 80 mm
          </Choice>
          <Choice active={wall.kind === 'glass'} onClick={() => commit((i) => setWallKind(i, wall.id, 'glass'))}>
            長虹玻璃 50 mm
          </Choice>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-2">
        {wall.door ? (
          <button
            type="button"
            className={BUTTON}
            onClick={() => selectPart({ type: 'door', id: partitionDoorId(wall.id) })}
          >
            <DoorOpen className="h-3.5 w-3.5 text-cream-caramel" />
            改門
          </button>
        ) : (
          <button
            type="button"
            className={BUTTON}
            disabled={!canHaveDoor(wall)}
            onClick={() => {
              commit((i) => addDoor(i, wall.id));
              selectPart({ type: 'door', id: partitionDoorId(wall.id) });
            }}
          >
            <Plus className="h-3.5 w-3.5 text-cream-caramel" />
            加門
          </button>
        )}
        <button type="button" className={BUTTON} onClick={() => commit((i) => turnWall(i, wall.id))}>
          <RotateCw className="h-3.5 w-3.5 text-cream-caramel" />
          轉 90°
        </button>
        <button
          type="button"
          className={`${BUTTON} col-span-2`}
          disabled={gaps.start < 0.001 && gaps.end < 0.001}
          onClick={() => commit((i) => closeWallGaps(i, wall.id))}
        >
          <MoveHorizontal className="h-3.5 w-3.5 text-cream-caramel" />
          兩端伸延到貼牆
        </button>
        {corners.map(({ end, made }) => (
          <button
            key={end}
            type="button"
            className={`${BUTTON} col-span-2`}
            onClick={() => commit(() => made.interior)}
          >
            <CornerDownRight className="h-3.5 w-3.5 text-cream-caramel" />
            {names[end].name}補一幅短牆封口
          </button>
        ))}
      </div>

      <DeleteButton label="刪除間隔牆" />
    </div>
  );
};

/** Front view of a door style */
const DoorThumbnail: React.FC<{ style: DoorStyle }> = ({ style }) => {
  const fill = style.finish === 'glass' ? '#D5E8F0' : style.finish === 'wood' ? '#DFC29B' : '#F7F1E7';
  const stroke = style.finish === 'glass' ? '#7A9BAC' : '#A08B73';
  const { motion } = style;
  return (
    <svg viewBox="0 0 64 44" className="h-10 w-14" aria-hidden="true">
      <rect x={motion === 'hinged' || motion === 'none' ? 20 : 8} y={4} width={24} height={37} fill="#EFE7DB" stroke="#CDBFAC" />
      {motion === 'sliding' && (
        <>
          <line x1={6} y1={4} x2={58} y2={4} stroke="#6E5C4D" strokeWidth={2} />
          <rect x={27} y={5} width={25} height={36} fill={fill} stroke={stroke} />
          <line x1={30.5} y1={19} x2={30.5} y2={27} stroke="#4A4038" strokeWidth={1.6} />
          <path d="M 24 23 h -10 m 3 -3 l -3 3 l 3 3" fill="none" stroke="#B5845A" strokeWidth={1.4} />
        </>
      )}
      {motion === 'folding' && (
        <>
          <line x1={6} y1={4} x2={58} y2={4} stroke="#6E5C4D" strokeWidth={2} />
          <path d="M 32 5 L 40 8 V 43 L 32 41 Z M 40 8 L 48 5 V 41 L 40 43 Z" fill={fill} stroke={stroke} />
        </>
      )}
      {motion === 'hinged' && (
        <>
          <path d="M 20 4 L 36 8 V 43 L 20 41 Z" fill={fill} stroke={stroke} />
          <line x1={31} y1={25} x2={34.5} y2={25.6} stroke="#4A4038" strokeWidth={1.8} />
        </>
      )}
      {finishLines(style, stroke)}
    </svg>
  );
};

/** Reeded glass or wood grooves on sliding leaves */
const finishLines = ({ finish, motion }: DoorStyle, stroke: string) =>
  motion === 'sliding' && finish !== 'cream'
    ? [36, 41, 46].map((x) => (
        <line key={x} x1={x} y1={7} x2={x} y2={39} stroke={stroke} strokeWidth={0.7} opacity={0.7} />
      ))
    : null;

const DoorPanel: React.FC<{ door: DoorOpening; leaf: DoorLeaf; wall: PartitionWall | null }> = ({
  door,
  leaf,
  wall,
}) => {
  const interior = useModelStore((s) => s.interior);
  const selectPart = useModelStore((s) => s.selectPart);
  const plan = usePlan();
  const footprints = useFootprints();
  const gesture = useGesture();
  const view = useViewEnds();
  // A door in a corner most likely has to stay in that corner
  const [fixedEdge, setFixedEdge] = useState<'start' | 'end'>(() => {
    if (!wall?.door) return 'start';
    const { from, to } = spanOf(wall);
    const { offset, width } = wall.door;
    return offset <= to - from - offset - width ? 'start' : 'end';
  });
  const { motion } = doorStyleOf(leaf.style);
  const { centre, normal, along } = doorFrame(door);
  const horizontal = along[1] === 0;

  const setLeaf = (patch: Partial<DoorLeaf>) =>
    commit((i) => (wall ? setDoor(i, wall.id, patch) : setFixedDoorLeaf(i, door.id, patch)));

  /** The side of the wall is named by the room there, or by direction if both sides are one room */
  const roomOn = (side: 1 | -1) => {
    const id = plan.roomAt(centre[0] + normal[0] * side * 0.4, centre[1] + normal[1] * side * 0.4);
    return { id, name: plan.rooms.find((r) => r.id === id)?.nameZh.replace(/（.*）| \(.*\)/, '') ?? id };
  };
  const [one, two] = [roomOn(1), roomOn(-1)];
  const sideName = (side: 1 | -1) => {
    if (one.id !== two.id) return (side === 1 ? one : two).name;
    const across = view(horizontal ? 'z' : 'x');
    return ((side === 1) === horizontal ? across.end : across.start).name;
  };
  const ends = view(horizontal ? 'x' : 'z');
  const inViewOrder = ends.mirrored ? (['end', 'start'] as const) : (['start', 'end'] as const);
  const wallLength = wall ? spanOf(wall).to - spanOf(wall).from : 0;

  return (
    <div className="space-y-3">
      <Header
        title={shortDoorName(door)}
        note={`${doorStyleOf(leaf.style).nameZh} · 闊 ${fmt(door.width)} mm`}
      />
      <Issues items={doorIssues(interior, door, footprints)} />

      {motion !== 'none' && (
        <section className={`${CARD} space-y-2`} aria-label="開門方向">
          <div>
            <h4 className="mb-1.5 text-[11px] font-semibold text-cream-espresso">
              {motion === 'hinged' ? '門鉸位置' : '門趟向'}（以而家畫面計）
            </h4>
            <div className="flex gap-1.5">
              {inViewOrder.map((end) => (
                <Choice key={end} active={leaf.hinge === end} onClick={() => setLeaf({ hinge: end })}>
                  <Arrow to={ends[end]} className="h-3 w-3" />
                  {ends[end].name}
                </Choice>
              ))}
            </div>
          </div>
          <div>
            <h4 className="mb-1.5 text-[11px] font-semibold text-cream-espresso">
              {motion === 'hinged' ? '門開向' : '門掛喺'}
            </h4>
            <div className="flex gap-1.5">
              {([-1, 1] as const).map((side) => (
                <Choice key={side} active={leaf.side === side} onClick={() => setLeaf({ side })}>
                  <span className="truncate">{sideName(side)}</span>
                </Choice>
              ))}
            </div>
          </div>
        </section>
      )}

      {wall?.door ? (
        <section className={`${CARD} space-y-2`} aria-label="門的位置及闊度">
          <SizeRow
            key={`${door.id}-offset`}
            label={`門位置（離牆身${ends.start.name}）`}
            valueMm={toMm(wall.door.offset)}
            minMm={toMm(JAMB_M)}
            maxMm={toMm(wallLength - JAMB_M - wall.door.width)}
            disabled={false}
            mirrored={ends.mirrored}
            onChange={(mm) => gesture.change((i) => setDoor(i, wall.id, { offset: mm / 1000 }))}
            onGestureEnd={gesture.end}
          />
          <SizeRow
            key={`${door.id}-width`}
            label="門洞闊度"
            valueMm={toMm(wall.door.width)}
            minMm={toMm(MIN_DOOR_M)}
            maxMm={toMm(maxDoorWidth(wall, fixedEdge))}
            disabled={false}
            // The thumb moves with the edge that moves
            mirrored={ends.mirrored !== (fixedEdge === 'end')}
            onChange={(mm) => gesture.change((i) => setDoorWidth(i, wall.id, mm / 1000, fixedEdge))}
            onGestureEnd={gesture.end}
          />
          <div className="flex items-center gap-1.5">
            <span className="shrink-0 text-[10.5px] text-cream-taupe">改闊度時固定</span>
            {inViewOrder.map((end) => (
              <Choice key={end} active={fixedEdge === end} onClick={() => setFixedEdge(end)}>
                {ends[end].name}
              </Choice>
            ))}
          </div>
          <p className="text-[10.5px] leading-relaxed text-cream-taupe">
            可以直接喺畫面拖門中間移位，或者拖門邊圓點改闊度，另一邊唔會郁。
          </p>
        </section>
      ) : (
        <p className="flex gap-1.5 rounded-xl bg-[#F4EFE6] p-2.5 text-[10.5px] leading-relaxed text-cream-taupe">
          <Lock className="mt-0.5 h-3 w-3 shrink-0 text-cream-caramel" />
          <span>
            門洞在預製混凝土牆，位置及闊度已鎖定，只可以換門款同方向。
            {door.fireRated && '廚房門原本是防火門，實際換款前要先問房署或管理處。'}
          </span>
        </p>
      )}

      <section>
        <h4 className="mb-1.5 text-[11px] font-semibold text-cream-espresso">一鍵換門</h4>
        <div className="grid grid-cols-2 gap-2">
          {DOOR_STYLES.map((style) => (
            <button
              key={style.id}
              type="button"
              aria-pressed={style.id === leaf.style}
              onClick={() => setLeaf({ style: style.id })}
              style={{ touchAction: 'manipulation' }}
              className={`flex flex-col items-start rounded-xl border p-2 text-left transition ${
                style.id === leaf.style
                  ? 'border-cream-caramel bg-[#F4EAD8]'
                  : 'border-[#E6DDD1] bg-white/90 hover:border-cream-caramel hover:bg-[#FCF8F2]'
              }`}
            >
              <span className="mb-1 flex w-full justify-center rounded-lg bg-[#F5F0E8] py-1">
                <DoorThumbnail style={style} />
              </span>
              <span className="text-[10.5px] font-semibold text-cream-espresso">{style.nameZh}</span>
              <span className="text-[9.5px] text-cream-taupe">{style.noteZh}</span>
            </button>
          ))}
        </div>
      </section>

      {wall && (
        <>
          <button type="button" className={`${BUTTON} w-full`} onClick={() => selectPart({ type: 'wall', id: wall.id })}>
            改呢道門所在的牆
          </button>
          <DeleteButton label="刪除門（封返實牆）" />
        </>
      )}
    </div>
  );
};

/** Editor for the selected wall or door */
export const InteriorPartPanel: React.FC = () => {
  const selected = useSelected();
  if (!selected) return null;
  if (selected.type === 'wall') return <WallPanel key={selected.wall.id} wall={selected.wall} />;
  const { door, wall } = selected;
  return door.leaf ? <DoorPanel key={door.id} door={door} leaf={door.leaf} wall={wall} /> : null;
};

const partitionsKey = (i: InteriorLayout) =>
  JSON.stringify(
    i.partitions.map((w) => [
      w.id,
      w.kind,
      w.start,
      w.end,
      w.door && [w.door.offset, w.door.width, doorKey(w.door)],
    ])
  );
const doorKey = (leaf: DoorLeaf) => `${leaf.style} ${leaf.hinge} ${leaf.side}`;

/** All movable walls and changeable doors, shown while nothing is selected; not while walking around */
export const InteriorListCard: React.FC = () => {
  const interior = useModelStore((s) => s.interior);
  const selectPart = useModelStore((s) => s.selectPart);
  const plan = usePlan();
  const walking = useModelStore((s) => s.cameraMode === 'fp');
  if (walking) return null;

  // A reloaded layout is a new object with the same contents
  const changed =
    partitionsKey(interior) !== partitionsKey(INITIAL_INTERIOR) ||
    Object.entries(INITIAL_INTERIOR.fixedDoors).some(
      ([id, leaf]) => doorKey(interior.fixedDoors[id]) !== doorKey(leaf)
    );

  const add = (kind: PartitionWall['kind'], axis: 'x' | 'z') => {
    const made = addWall(interior, kind, axis);
    if (!made) return;
    commit(() => made.interior);
    selectPart({ type: 'wall', id: made.id });
  };

  return (
    <section className="rounded-xl border border-[#E6DDD1] bg-white/85 p-3" aria-label="間隔牆及門">
      <div className="mb-2 flex items-center justify-between">
        <h4 className="text-[11px] font-semibold text-cream-espresso">間隔牆及門</h4>
        {changed && (
          <button
            type="button"
            onClick={() => commit(() => INITIAL_INTERIOR)}
            className="flex items-center gap-1 text-[10.5px] font-medium text-cream-caramel hover:underline"
          >
            <RotateCcw className="h-3 w-3" />
            還原間隔
          </button>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {interior.partitions.map((w) => (
          <button
            key={w.id}
            type="button"
            onClick={() => selectPart({ type: 'wall', id: w.id })}
            className="rounded-full border border-[#E6DDD1] bg-[#FAF7F2] px-2.5 py-1 text-[10.5px] font-medium text-cream-espresso hover:border-cream-caramel"
          >
            {w.label}
          </button>
        ))}
        {plan.doors.map((d) =>
          d.leaf ? (
            <button
              key={d.id}
              type="button"
              onClick={() => selectPart({ type: 'door', id: d.id })}
              className="flex items-center gap-1 rounded-full border border-[#E6DDD1] bg-[#F4EAD8]/70 px-2.5 py-1 text-[10.5px] font-medium text-cream-espresso hover:border-cream-caramel"
            >
              <DoorOpen className="h-3 w-3 text-cream-caramel" />
              {shortDoorName(d)}
            </button>
          ) : null
        )}
      </div>
      <div className="mt-2 grid grid-cols-2 gap-1.5">
        <button type="button" className={BUTTON} onClick={() => add('solid', 'x')}>
          <Plus className="h-3 w-3 text-cream-caramel" />橫向實牆
        </button>
        <button type="button" className={BUTTON} onClick={() => add('solid', 'z')}>
          <Plus className="h-3 w-3 text-cream-caramel" />直向實牆
        </button>
        <button type="button" className={BUTTON} onClick={() => add('glass', 'x')}>
          <Plus className="h-3 w-3 text-cream-caramel" />橫向玻璃
        </button>
        <button type="button" className={BUTTON} onClick={() => add('glass', 'z')}>
          <Plus className="h-3 w-3 text-cream-caramel" />直向玻璃
        </button>
      </div>
      <p className="mt-2 text-[10.5px] leading-relaxed text-cream-taupe">
        模型只供試排。實際間隔要以收樓時的《裝修指引》及房署批核為準。
      </p>
    </section>
  );
};
