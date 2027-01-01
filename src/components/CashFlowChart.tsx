import { BudgetSimulation, formatMoney } from '../engine/budgetEngine';
import { Lang, UI_TEXT } from '../i18n/translations';

interface CashFlowChartProps {
  lang: Lang;
  sim: BudgetSimulation;
  useGracePeriod: boolean;
}

export function CashFlowChart({ lang, sim, useGracePeriod }: CashFlowChartProps) {
  const t = UI_TEXT[lang];
  const width = 760;
  const height = 240;
  const padL = 60;
  const padR = 20;
  const padT = 28;
  const padB = 34;

  const balances = [1500, ...sim.timeline.map((p) => p.balance)];
  const minVal = Math.min(0, ...balances);
  const maxVal = Math.max(2500, ...balances);
  const span = Math.max(1000, maxVal - minVal);
  const yPad = span * 0.12;
  const yMin = minVal - yPad;
  const yMax = maxVal + yPad;

  const xFor = (idx: number) => padL + (idx / 12) * (width - padL - padR);
  const yFor = (val: number) =>
    padT + (1 - (val - yMin) / (yMax - yMin)) * (height - padT - padB);

  const linePath = balances
    .map((val, idx) => `${idx === 0 ? 'M' : 'L'} ${xFor(idx).toFixed(1)} ${yFor(val).toFixed(1)}`)
    .join(' ');

  const zeroY = yFor(0);
  const areaPath = `${linePath} L ${xFor(12).toFixed(1)} ${zeroY.toFixed(1)} L ${xFor(0).toFixed(1)} ${zeroY.toFixed(1)} Z`;
  const endsNegative = sim.endingBalance12Mo < 0;
  const strokeColor = endsNegative ? '#b93232' : '#1c7c59';
  const fillColor = endsNegative ? 'rgba(185, 50, 50, 0.10)' : 'rgba(28, 124, 89, 0.10)';
  const cliffX = xFor(6.5);

  const yTicks = [yMin + yPad, 0, yMax - yPad].filter(
    (v, i, arr) => arr.findIndex((o) => Math.abs(o - v) < span * 0.18) === i
  );

  return (
    <div className="chart-wrap">
      <div className="chart-header">
        <div>
          <strong style={{ fontSize: '0.92rem' }}>{t.timelineTitle}</strong>
          <div style={{ fontSize: '0.76rem', color: 'var(--muted)' }}>{t.timelineSub}</div>
        </div>
        <div className="tabular" style={{ display: 'flex', gap: 14, fontSize: '0.82rem' }}>
          <span>
            <span style={{ color: 'var(--muted)' }}>{t.endingCash}: </span>
            <strong style={{ color: endsNegative ? 'var(--coral)' : 'var(--emerald)' }}>
              {formatMoney(sim.endingBalance12Mo)}
            </strong>
          </span>
          <span>
            <span style={{ color: 'var(--muted)' }}>{t.lowestCash}: </span>
            <strong style={{ color: sim.lowestBalance12Mo < 0 ? 'var(--coral)' : 'var(--ink)' }}>
              {formatMoney(sim.lowestBalance12Mo)}
            </strong>
          </span>
        </div>
      </div>

      <svg
        role="img"
        aria-label={`${t.timelineTitle}: starts at $1,500, ends at ${formatMoney(sim.endingBalance12Mo)}`}
        viewBox={`0 0 ${width} ${height}`}
        className="chart-svg"
      >
        <title>{t.timelineTitle}</title>

        {useGracePeriod && (
          <g>
            <rect
              x={xFor(0)}
              y={padT}
              width={cliffX - xFor(0)}
              height={height - padT - padB}
              fill="rgba(217, 107, 67, 0.045)"
            />
            <line
              x1={cliffX}
              x2={cliffX}
              y1={padT - 6}
              y2={height - padB}
              stroke="#d96b43"
              strokeWidth="1.6"
              strokeDasharray="5 4"
            />
            <text
              x={cliffX}
              y={padT - 11}
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill="#b64f2a"
            >
              {lang === 'en' ? 'Month 7: Grace ends' : '第 7 月：宽限期结束'}
            </text>
          </g>
        )}

        {yTicks.map((tick) => {
          const y = yFor(tick);
          return (
            <g key={Math.round(tick)}>
              <line
                x1={padL}
                x2={width - padR}
                y1={y}
                y2={y}
                stroke={Math.abs(tick) < 1 ? '#999487' : '#e5e2d7'}
                strokeDasharray={Math.abs(tick) < 1 ? '4 4' : undefined}
                strokeWidth={Math.abs(tick) < 1 ? 1.3 : 1}
              />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="11"
                fill="#5e5d59"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {formatMoney(tick)}
              </text>
            </g>
          );
        })}

        <path d={areaPath} fill={fillColor} />
        <path d={linePath} fill="none" stroke={strokeColor} strokeWidth="2.8" strokeLinejoin="round" />

        {sim.timeline.map((pt) => {
          const cx = xFor(pt.month);
          const cy = yFor(pt.balance);
          const hasShock = pt.shockAmount > 0;
          return (
            <g key={pt.month}>
              <circle
                cx={cx}
                cy={cy}
                r={hasShock ? 5.5 : 3.2}
                fill={hasShock ? '#d96b43' : strokeColor}
                stroke="#ffffff"
                strokeWidth="1.5"
              >
                <title>
                  M{pt.month}: {formatMoney(pt.balance)} | Loan: {formatMoney(pt.loanPaymentThisMonth)}
                  {hasShock ? ` | Shock: -${formatMoney(pt.shockAmount)}` : ''}
                </title>
              </circle>
              <text x={cx} y={height - 10} textAnchor="middle" fontSize="11" fill="#5e5d59">
                M{pt.month}
              </text>
            </g>
          );
        })}
        <text x={xFor(0)} y={height - 10} textAnchor="middle" fontSize="11" fill="#5e5d59">
          {lang === 'en' ? 'Grad' : '毕业'}
        </text>
      </svg>
    </div>
  );
}
