import React from 'react';
import { AlertTriangle, ClipboardCheck } from 'lucide-react';
import { FRAMING_PLAN, SURVEY } from '../store/useModelStore';

const mm = (meters: number) => Math.round(meters * 1000).toLocaleString('en-US');

const LOFT_TONE = {
  ok: 'border-[#E6DDD1] bg-[#F5F0E8] text-cream-taupe',
  unverified: 'border-[#E6DDD1] bg-[#F5F0E8] text-cream-taupe',
  reduced: 'border-amber-400/70 bg-amber-50 text-amber-950',
  infeasible: 'border-red-300 bg-red-50 text-red-800',
} as const;

/** Loft bed headroom result; `alertOnly` hides it unless the beam actually causes a problem */
export const LoftHeadroomNotice: React.FC<{ alertOnly?: boolean; className?: string }> = ({
  alertOnly = false,
  className = '',
}) => {
  const { status, messageZh } = SURVEY.loft;
  const isAlert = status === 'reduced' || status === 'infeasible';
  if (alertOnly && !isAlert) return null;
  return (
    <p
      role={isAlert ? 'alert' : undefined}
      className={`flex items-start gap-1.5 rounded-lg border px-2 py-1.5 text-[10.5px] leading-relaxed ${LOFT_TONE[status]} ${className}`}
    >
      {isAlert && <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />}
      <span>{messageZh}</span>
    </p>
  );
};

const VerifiedBadge: React.FC<{ verified: boolean; pendingLabel?: string }> = ({
  verified,
  pendingLabel = '估算',
}) => (
  <span
    className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9.5px] font-semibold ${
      verified ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-900'
    }`}
  >
    {verified ? '已核實' : pendingLabel}
  </span>
);

export const SurveyStatusCard: React.FC = () => {
  const p = FRAMING_PLAN.pendingSurveyParams;
  const sills = FRAMING_PLAN.windows.map((w) => `${w.id} ${mm(w.sillHeight)}`).join(' · ');
  const { envelope } = FRAMING_PLAN;
  const plasterMm = p.plasterToleranceMm.estimatedMm;
  const mcb = SURVEY.mcb;

  const rows: { label: string; value: string; verified: boolean; pendingLabel?: string }[] = [
    {
      label: '天花橫樑深度',
      value: SURVEY.beamDropM > 0 ? `${mm(SURVEY.beamDropM)} mm` : '0 mm（模型未有顯示橫樑）',
      verified: p.dropBeams.verified,
    },
    { label: '窗台高度 (mm)', value: sills, verified: p.windowSillsM.verified },
    {
      label: '批盪厚度',
      value:
        SURVEY.plasterM > 0
          ? `${plasterMm} mm，廳房淨尺寸 ${mm(envelope.maxX - envelope.minX - 2 * SURVEY.plasterM)} × ${mm(envelope.hallMaxZ - envelope.hallMinZ - 2 * SURVEY.plasterM)} mm`
          : `${plasterMm} mm（模型以結構面顯示，未計批盪）`,
      verified: p.plasterToleranceMm.verified,
    },
    {
      label: '電箱位置 (mm)',
      value: `X ${mm(mcb.x)} · Y ${mm(mcb.y)} · Z ${mm(mcb.z)}`,
      verified: p.mcbAndGasCoordinates.verified,
    },
    {
      label: '冷氣機台',
      value: `${p.acMultiSplitReadiness.platformCount} 個；${p.acMultiSplitReadiness.recommendedSystem}`,
      verified: p.acMultiSplitReadiness.verified,
      pendingLabel: '待核實',
    },
    {
      label: '核准間隔圖',
      value: p.approvedPartitionPlan.sourceDoc,
      verified: p.approvedPartitionPlan.verified,
      pendingLabel: '待核實',
    },
  ];

  return (
    <div className="rounded-xl border border-[#E6DDD1] bg-white/85 p-3">
      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-cream-espresso">
        <ClipboardCheck className="h-3.5 w-3.5 text-cream-caramel" />
        收樓實測參數
      </div>
      <dl className="mt-1.5 space-y-1.5">
        {rows.map((row) => (
          <div key={row.label}>
            <dt className="flex items-center justify-between gap-2 text-[10.5px] font-medium text-cream-espresso">
              {row.label}
              <VerifiedBadge verified={row.verified} pendingLabel={row.pendingLabel} />
            </dt>
            <dd className="text-[10.5px] leading-relaxed tabular-nums text-cream-taupe">{row.value}</dd>
          </div>
        ))}
      </dl>
      <LoftHeadroomNotice className="mt-2" />
      {SURVEY.issuesZh.map((issue) => (
        <p
          key={issue}
          role="alert"
          className="mt-1.5 rounded-lg border border-red-300 bg-red-50 px-2 py-1.5 text-[10.5px] leading-relaxed text-red-800"
        >
          {issue}
        </p>
      ))}
    </div>
  );
};
