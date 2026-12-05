import type { ReactNode } from "react";
import type { SectionType } from "@/lib/content/sections";

const B = "fill-silhouette-block";
const L = "fill-silhouette-line";
const A = "fill-accent/70";

function Lines({ x, y, widths, gap = 5, h = 2.5 }: { x: number; y: number; widths: number[]; gap?: number; h?: number }) {
  return (
    <>
      {widths.map((w, i) => (
        <rect key={i} x={x} y={y + i * gap} width={w} height={h} rx={1} className={L} />
      ))}
    </>
  );
}

const SHAPES: Record<SectionType, ReactNode> = {
  hero: (
    <>
      <rect x={0} y={0} width={120} height={64} className={B} />
      <rect x={10} y={14} width={18} height={2.5} rx={1} className={A} />
      <rect x={10} y={21} width={58} height={6} rx={1} className={L} />
      <rect x={10} y={30} width={44} height={6} rx={1} className={L} />
      <Lines x={10} y={41} widths={[52]} />
      <rect x={10} y={49} width={18} height={6} rx={1} className={A} />
      <rect x={31} y={49} width={18} height={6} rx={1} className={L} />
    </>
  ),
  whoWeAre: (
    <>
      <rect x={10} y={10} width={16} height={2.5} rx={1} className={A} />
      <rect x={10} y={16} width={40} height={5} rx={1} className={L} />
      <Lines x={10} y={27} widths={[46, 44, 46, 30]} />
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <circle cx={70} cy={17 + i * 10} r={1.8} className={A} />
          <rect x={75} y={16 + i * 10} width={34} height={2.5} rx={1} className={L} />
        </g>
      ))}
    </>
  ),
  missionVision: (
    <>
      {[8, 63].map((x) => (
        <g key={x}>
          <rect x={x} y={10} width={49} height={44} rx={2} className={B} />
          <rect x={x + 6} y={17} width={16} height={2.5} rx={1} className={A} />
          <Lines x={x + 6} y={25} widths={[36, 34, 37, 22]} />
        </g>
      ))}
    </>
  ),
  values: (
    <>
      {[0, 1, 2].flatMap((c) =>
        [0, 1].map((r) => (
          <g key={`${c}-${r}`}>
            <rect x={8 + c * 36} y={8 + r * 25} width={32} height={21} rx={2} className={B} />
            <rect x={12 + c * 36} y={12 + r * 25} width={6} height={2.5} rx={1} className={A} />
            <Lines x={12 + c * 36} y={18 + r * 25} widths={[22, 18]} />
          </g>
        )),
      )}
    </>
  ),
  services: (
    <>
      <rect x={0} y={0} width={120} height={64} className={B} />
      <rect x={10} y={8} width={30} height={5} rx={1} className={L} />
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <rect x={10} y={20 + i * 10} width={5} height={2.5} rx={1} className={A} />
          <rect x={19} y={20 + i * 10} width={60 - i * 6} height={2.5} rx={1} className={L} />
          <rect x={10} y={25 + i * 10} width={100} height={0.6} className={L} />
        </g>
      ))}
    </>
  ),
  projects: (
    <>
      <rect x={8} y={7} width={36} height={5} rx={1} className={L} />
      <rect x={8} y={15} width={18} height={2.5} rx={1} className={A} />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={8 + i * 36} y={22} width={32} height={22} rx={2} className={B} />
          <Lines x={8 + i * 36} y={48} widths={[26, 18]} />
        </g>
      ))}
    </>
  ),
  recognition: (
    <>
      <rect x={14} y={8} width={34} height={48} rx={2} className={B} />
      <rect x={20} y={15} width={22} height={2.5} rx={1} className={A} />
      <Lines x={20} y={22} widths={[22, 18, 22, 14]} />
      <rect x={58} y={12} width={18} height={2.5} rx={1} className={A} />
      <rect x={58} y={18} width={46} height={5} rx={1} className={L} />
      <Lines x={58} y={29} widths={[48, 44, 48, 30]} />
    </>
  ),
  team: (
    <>
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={8 + i * 36} y={8} width={32} height={48} rx={2} className={B} />
          <circle cx={24 + i * 36} cy={24} r={8} className={L} />
          <rect x={14 + i * 36} y={38} width={20} height={2.5} rx={1} className={L} />
          <rect x={17 + i * 36} y={44} width={14} height={2.5} rx={1} className={A} />
        </g>
      ))}
    </>
  ),
  contact: (
    <>
      <rect x={10} y={10} width={30} height={5} rx={1} className={L} />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={10} y={22 + i * 9} width={10} height={2.5} rx={1} className={A} />
          <rect x={23} y={22 + i * 9} width={22} height={2.5} rx={1} className={L} />
        </g>
      ))}
      <rect x={60} y={10} width={50} height={7} rx={1} className={B} />
      <rect x={60} y={20} width={50} height={7} rx={1} className={B} />
      <rect x={60} y={30} width={50} height={14} rx={1} className={B} />
      <rect x={60} y={47} width={20} height={6} rx={1} className={A} />
    </>
  ),
  gallery: (
    <>
      <rect x={14} y={6} width={92} height={46} rx={2} className={B} />
      <circle cx={22} cy={29} r={4} className={L} />
      <circle cx={98} cy={29} r={4} className={L} />
      {[0, 1, 2, 3].map((i) => (
        <circle key={i} cx={52 + i * 5} cy={58} r={1.5} className={i === 0 ? A : L} />
      ))}
    </>
  ),
  clientsMarquee: (
    <>
      <rect x={34} y={12} width={52} height={3} rx={1} className={L} />
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={i} x={4 + i * 24} y={28} width={18} height={12} rx={2} className={B} opacity={i === 0 || i === 4 ? 0.45 : 1} />
      ))}
    </>
  ),
  testimonials: (
    <>
      {[8, 63].map((x) => (
        <g key={x}>
          <rect x={x} y={10} width={49} height={44} rx={2} className={B} />
          <text x={x + 5} y={24} className="fill-accent/80" fontSize={14} fontFamily="serif">
            “
          </text>
          <Lines x={x + 6} y={27} widths={[36, 34, 30]} />
          <circle cx={x + 9} cy={47} r={3} className={L} />
          <rect x={x + 15} y={46} width={16} height={2.5} rx={1} className={L} />
        </g>
      ))}
    </>
  ),
  stats: (
    <>
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={10 + i * 36} y={18} width={22} height={10} rx={1} className={A} />
          <rect x={10 + i * 36} y={33} width={26} height={2.5} rx={1} className={L} />
          <rect x={10 + i * 36} y={39} width={18} height={2.5} rx={1} className={L} />
        </g>
      ))}
    </>
  ),
  simpleText: (
    <>
      <rect x={35} y={12} width={50} height={5} rx={1} className={L} />
      <Lines x={20} y={26} widths={[80, 76, 80, 56]} />
    </>
  ),
  imageText: (
    <>
      <rect x={8} y={8} width={48} height={48} rx={2} className={B} />
      <rect x={64} y={14} width={16} height={2.5} rx={1} className={A} />
      <rect x={64} y={20} width={44} height={5} rx={1} className={L} />
      <Lines x={64} y={31} widths={[46, 42, 46, 28]} />
    </>
  ),
};

/** Simple wireframe of a section layout, for the section picker. */
export function SectionSilhouette({ type }: { type: SectionType }) {
  return (
    <svg
      viewBox="0 0 120 64"
      aria-hidden="true"
      className="block h-auto w-full rounded-sm border border-line bg-background"
    >
      {SHAPES[type]}
    </svg>
  );
}
