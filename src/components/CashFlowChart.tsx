import { BudgetSimulation, formatMoney } from '../engine/budgetEngine';
import { Lang, UI_TEXT } from '../i18n/translations';

interface CashFlowChartProps {
  lang: Lang;
  sim: BudgetSimulation;
}

export function CashFlowChart({ lang, sim }: CashFlowChartProps) {
  const t = UI_TEXT[lang];
  const width = 680;
  const height = 220;
  const padL = 56;
  const padR = 20;
  const padT = 20;
  const padB = 34;

  const balances = [1500, ...sim.timeline.map((p) => p.balance)];
  const minVal = Math.min(0, ...balances);
  const maxVal = Math.max(2500, ...balances);
  const span = Math.max(1000, maxVal - minVal);
  const yPad = span * 0.1;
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
  const strokeColor = endsNegative ? '#b93232' : '#1e7f5c';
  const fillColor = endsNegative ? 'rgba(185, 50, 50, 0.11)' : 'rgba(30, 127, 92, 0.11)';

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
        <div className="chart-stats tabular">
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
          <span>
            <span style={{ color: 'var(--muted)' }}>{t.emergencyRunway}: </span>
            <strong>
              {sim.emergencyFundMonths.toFixed(1)} {t.monthsUnit}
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
                strokeWidth={Math.abs(tick) < 1 ? 1.4 : 1}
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
                  M{pt.month}: {formatMoney(pt.balance)}
                  {hasShock ? ` (Shock: -${formatMoney(pt.shockAmount)})` : ''}
                </title>
              </circle>
              <text x={cx} y={height - 10} textAnchor="middle" fontSize="11" fill="#5e5d59">
                M{pt.month}
              </text>
            </g>
          );
        })}
        <text x={xFor(0)} y={height - 10} textAnchor="middle" fontSize="11" fill="#5e5d59">
          {lang === 'en' ? 'Start' : '毕业'}
        </text>
      </svg>
    </div>
  );
}
