import { useId, useState } from 'react';
import { BudgetSimulation, formatMoney } from '../engine/budgetEngine';
import { Lang, UI_TEXT } from '../i18n/translations';

interface CashFlowChartProps {
  lang: Lang;
  sim: BudgetSimulation;
  useGracePeriod: boolean;
}

export function CashFlowChart({ lang, sim, useGracePeriod }: CashFlowChartProps) {
  const t = UI_TEXT[lang];
  const gradientId = useId();
  const [hoveredMonth, setHoveredMonth] = useState<number | null>(null);

  const width = 760;
  const height = 248;
  const padL = 62;
  const padR = 20;
  const padT = 30;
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
  const strokeColor = endsNegative ? '#a62828' : '#166549';
  const cliffX = xFor(6.5);
  const colWidth = (width - padL - padR) / 12;

  const yTicks = [yMin + yPad, 0, yMax - yPad].filter(
    (v, i, arr) => arr.findIndex((o) => Math.abs(o - v) < span * 0.18) === i
  );

  const activePoint =
    hoveredMonth !== null && hoveredMonth >= 1
      ? sim.timeline[hoveredMonth - 1]
      : null;

  return (
    <div className="chart-wrap">
      <div className="chart-header">
        <div>
          <strong style={{ fontSize: '0.92rem' }}>{t.timelineTitle}</strong>
          <div style={{ fontSize: '0.76rem', color: 'var(--muted)' }}>{t.timelineSub}</div>
        </div>

        <div className="chart-readout tabular">
          {activePoint ? (
            <>
              <strong>M{activePoint.month}</strong>
              <span>
                <span style={{ color: 'var(--muted)' }}>{lang === 'en' ? 'Bal' : '余额'}: </span>
                <strong style={{ color: activePoint.balance < 0 ? 'var(--coral)' : 'var(--emerald)' }}>
                  {formatMoney(activePoint.balance)}
                </strong>
              </span>
              <span>
                <span style={{ color: 'var(--muted)' }}>{lang === 'en' ? 'Loan' : '学贷'}: </span>
                <strong>{formatMoney(activePoint.loanPaymentThisMonth)}</strong>
              </span>
              {activePoint.shockAmount > 0 && (
                <span style={{ color: 'var(--accent-dark)', fontWeight: 700 }}>
                  -{formatMoney(activePoint.shockAmount)}
                </span>
              )}
            </>
          ) : (
            <>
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
            </>
          )}
        </div>
      </div>

      <svg
        role="img"
        aria-label={`${t.timelineTitle}: starts at $1,500, ends at ${formatMoney(sim.endingBalance12Mo)}`}
        viewBox={`0 0 ${width} ${height}`}
        className="chart-svg"
        onMouseLeave={() => setHoveredMonth(null)}
      >
        <title>{t.timelineTitle}</title>
        <defs>
          <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.22" />
            <stop offset="100%" stopColor={strokeColor} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {useGracePeriod && (
          <g>
            <rect
              x={xFor(0)}
              y={padT}
              width={cliffX - xFor(0)}
              height={height - padT - padB}
              fill="rgba(217, 107, 67, 0.05)"
            />
            <line
              x1={cliffX}
              x2={cliffX}
              y1={padT - 6}
              y2={height - padB}
              stroke="#c84b28"
              strokeWidth="1.6"
              strokeDasharray="5 4"
            />
            <text
              x={cliffX}
              y={padT - 11}
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill="#a2381c"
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

        <path d={areaPath} fill={`url(#${gradientId})`} />
        <path
          d={linePath}
          fill="none"
          stroke={strokeColor}
          strokeWidth="2.8"
          strokeLinejoin="round"
          strokeLinecap="round"
          className="chart-line-draw"
        />

        {hoveredMonth !== null && hoveredMonth >= 1 && (
          <line
            x1={xFor(hoveredMonth)}
            x2={xFor(hoveredMonth)}
            y1={padT}
            y2={height - padB}
            stroke="#171715"
            strokeOpacity="0.24"
            strokeWidth="1.2"
          />
        )}

        {sim.timeline.map((pt) => {
          const cx = xFor(pt.month);
          const cy = yFor(pt.balance);
          const hasShock = pt.shockAmount > 0;
          const isHovered = hoveredMonth === pt.month;
          return (
            <g key={pt.month}>
              {isHovered && (
                <circle
                  cx={cx}
                  cy={cy}
                  r={10}
                  fill={hasShock ? 'rgba(217, 107, 67, 0.2)' : 'rgba(28, 124, 89, 0.16)'}
                />
              )}
              <circle
                cx={cx}
                cy={cy}
                r={isHovered ? 6 : hasShock ? 5.2 : 3.2}
                fill={hasShock ? '#c84b28' : strokeColor}
                stroke="#ffffff"
                strokeWidth="1.6"
              >
                <title>
                  M{pt.month}: {formatMoney(pt.balance)} | Loan: {formatMoney(pt.loanPaymentThisMonth)}
                  {hasShock ? ` | Shock: -${formatMoney(pt.shockAmount)}` : ''}
                </title>
              </circle>
              <text
                x={cx}
                y={height - 10}
                textAnchor="middle"
                fontSize="11"
                fontWeight={isHovered ? 700 : 400}
                fill={isHovered ? '#171715' : '#5e5d59'}
              >
                M{pt.month}
              </text>
              <rect
                x={cx - colWidth / 2}
                y={padT}
                width={colWidth}
                height={height - padT - padB + 22}
                className="chart-hit"
                onMouseEnter={() => setHoveredMonth(pt.month)}
              />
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
