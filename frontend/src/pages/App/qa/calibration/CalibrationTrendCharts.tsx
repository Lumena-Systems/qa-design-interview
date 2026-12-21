import { CALIBRATION_THRESHOLDS, type JudgeEvalRunDto } from '@shared/qa-judge-eval';

import { sparklinePoints, seriesPoint, refLineY, fmtPct } from './calibration-format';

const W = 320;
const H = 64;

interface TrendProps {
  runs: JudgeEvalRunDto[];
  /** The currently-selected run id (clicking a point selects it). */
  selectedRunId?: string | null;
  onSelectRun?: (runId: string) => void;
}

/** A single trend panel: title, a value/floor caption, and an inline-SVG plot
 * of one series over the run history with optional CI band, reference floor /
 * ceiling band, and clickable per-run dots (drift dots tinted red). No chart dep. */
function TrendPanel({
  title,
  caption,
  runs,
  values,
  domain,
  floor,
  ceilingBand,
  ciBand,
  zeroBaseline,
  selectedRunId,
  onSelectRun,
}: {
  title: string;
  caption: string;
  runs: JudgeEvalRunDto[];
  values: number[];
  domain: { min: number; max: number };
  floor?: { value: number; label: string };
  ceilingBand?: number | null;
  ciBand?: Array<{ lo: number; hi: number }>;
  zeroBaseline?: boolean;
  selectedRunId?: string | null;
  onSelectRun?: (runId: string) => void;
}) {
  const points = sparklinePoints(values, W, H, domain);
  const floorY = floor ? refLineY(floor.value, H, domain) : null;
  const ceilY = ceilingBand != null ? refLineY(ceilingBand, H, domain) : null;

  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between">
        <h4 className="text-xs font-semibold text-foreground">{title}</h4>
        <span className="text-[11px] text-muted-foreground">{caption}</span>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        preserveAspectRatio="none"
        role="img"
        aria-label={`${title} trend over ${runs.length} runs`}
      >
        {/* Human-ceiling band: from the ceiling line up to the top of the box. */}
        {ceilY != null && (
          <rect x={0} y={1} width={W} height={Math.max(0, ceilY - 1)} className="fill-green-500/10" />
        )}
        {/* Wilson CI band as a filled polygon (lo edge forward, hi edge back). */}
        {ciBand && ciBand.length === values.length && values.length > 1 && (
          <polygon
            className="fill-blue-500/10"
            points={[
              ...ciBand.map((c, i) => {
                const p = seriesPoint(i, values.length, c.lo, W, H, domain);
                return `${p.x.toFixed(2)},${p.y.toFixed(2)}`;
              }),
              ...[...ciBand].reverse().map((c, ri) => {
                const i = ciBand.length - 1 - ri;
                const p = seriesPoint(i, values.length, c.hi, W, H, domain);
                return `${p.x.toFixed(2)},${p.y.toFixed(2)}`;
              }),
            ].join(' ')}
          />
        )}
        {/* Zero baseline (false-pass gate requires 0) — a hard red line. */}
        {zeroBaseline && (
          <line
            x1={0}
            x2={W}
            y1={refLineY(0, H, domain)}
            y2={refLineY(0, H, domain)}
            className="stroke-red-500"
            strokeWidth={1}
          />
        )}
        {/* Dashed floor (a hard threshold). */}
        {floorY != null && (
          <line
            x1={0}
            x2={W}
            y1={floorY}
            y2={floorY}
            className="stroke-muted-foreground/60"
            strokeWidth={1}
            strokeDasharray="4 3"
          />
        )}
        {/* The series line. */}
        {values.length > 1 && (
          <polyline points={points} className="fill-none stroke-foreground/70" strokeWidth={1.5} />
        )}
        {/* Per-run dots: drift runs tinted red; selected run ringed. */}
        {values.map((v, i) => {
          const p = seriesPoint(i, values.length, v, W, H, domain);
          const run = runs[i];
          if (!run) return null;
          const isSelected = run.id === selectedRunId;
          return (
            <g key={run.id}>
              {isSelected && (
                <circle cx={p.x} cy={p.y} r={5} className="fill-none stroke-accent" strokeWidth={1.5} />
              )}
              <circle
                cx={p.x}
                cy={p.y}
                r={run.driftFlag ? 3.5 : 2.5}
                className={run.driftFlag ? 'fill-red-500' : 'fill-foreground/80'}
              />
              {onSelectRun && (
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={8}
                  className="cursor-pointer fill-transparent"
                  onClick={() => onSelectRun(run.id)}
                >
                  <title>
                    {new Date(run.runAt).toLocaleDateString()}
                    {run.driftFlag ? ' · drift' : ''}
                  </title>
                </circle>
              )}
            </g>
          );
        })}
      </svg>
      {floor && <p className="mt-0.5 text-[10px] text-muted-foreground">Dashed = {floor.label}</p>}
    </div>
  );
}

/** Stacked κ / agreement / false-pass trend charts over the run history. Replaces
 * the plain history <ul> so improvement / degradation / oscillation is visible at
 * a glance. κ shows a dashed floor (0.60) + a faint human-ceiling band
 * (interRaterKappa); agreement shows a shaded Wilson CI band + dashed 0.75 floor;
 * false-pass is a step series with a hard red zero-line (the gate requires 0). */
export function CalibrationTrendCharts({ runs, selectedRunId, onSelectRun }: TrendProps) {
  if (runs.length === 0) return null;
  const t = CALIBRATION_THRESHOLDS;
  const latest = runs[runs.length - 1];
  const ceiling = latest?.interRaterKappa ?? null;
  const maxFp = Math.max(1, ...runs.map((r) => r.falsePassCount));

  return (
    <div>
      <h3 className="mb-3 text-sm font-semibold text-foreground">Calibration trends</h3>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <TrendPanel
          title="Cohen's κ"
          caption={`now ${latest?.cohenKappa.toFixed(2) ?? '—'}${ceiling != null ? ` / ceil ${ceiling.toFixed(2)}` : ''}`}
          runs={runs}
          values={runs.map((r) => r.cohenKappa)}
          domain={{ min: 0, max: 1 }}
          floor={{ value: t.kappaFloor, label: `κ floor ${t.kappaFloor.toFixed(2)}` }}
          ceilingBand={ceiling}
          selectedRunId={selectedRunId}
          onSelectRun={onSelectRun}
        />
        <TrendPanel
          title="Agreement"
          caption={`now ${latest ? fmtPct(latest.agreementRate) : '—'}`}
          runs={runs}
          values={runs.map((r) => r.agreementRate)}
          domain={{ min: 0, max: 1 }}
          floor={{ value: t.agreementWilsonLoFloor, label: `floor ${fmtPct(t.agreementWilsonLoFloor)}` }}
          ciBand={runs.map((r) => ({ lo: r.agreementWilsonLo, hi: r.agreementWilsonHi }))}
          selectedRunId={selectedRunId}
          onSelectRun={onSelectRun}
        />
        <TrendPanel
          title="False-pass count"
          caption={`now ${latest?.falsePassCount ?? '—'} · gate = 0`}
          runs={runs}
          values={runs.map((r) => r.falsePassCount)}
          domain={{ min: 0, max: maxFp }}
          zeroBaseline
          selectedRunId={selectedRunId}
          onSelectRun={onSelectRun}
        />
      </div>
    </div>
  );
}
