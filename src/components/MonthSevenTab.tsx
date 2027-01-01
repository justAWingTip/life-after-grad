import { Zap } from 'lucide-react';
import { BudgetSimulation, formatMoney, SHOCK_EVENTS } from '../engine/budgetEngine';
import { useAnimatedNumber } from '../hooks/useAnimatedNumber';
import { Lang, UI_TEXT } from '../i18n/translations';
import { RepaymentMode } from '../types/gradbuddy';
import { CashFlowChart } from './CashFlowChart';

interface MonthSevenTabProps {
  lang: Lang;
  sim: BudgetSimulation;
  useGracePeriod: boolean;
  activeShockIds: string[];
  onToggleGracePeriod: () => void;
  onRepaymentModeChange: (mode: RepaymentMode) => void;
  onToggleShock: (shockId: string) => void;
}

export function MonthSevenTab({
  lang,
  sim,
  useGracePeriod,
  activeShockIds,
  onToggleGracePeriod,
  onRepaymentModeChange,
  onToggleShock,
}: MonthSevenTabProps) {
  const t = UI_TEXT[lang];
  const animGrace = useAnimatedNumber(sim.gracePeriodMonthlySurplus, 280);
  const animAfter = useAnimatedNumber(sim.postGraceMonthlySurplus, 280);
  const animDrop = useAnimatedNumber(sim.month7Drop, 280);

  const modes: Array<{ key: RepaymentMode; label: string }> = [
    { key: 'recommended', label: t.modeRecommended },
    { key: 'lowest_fixed', label: t.modeLowestFixed },
    { key: 'minimum', label: t.modeMinimum },
  ];

  return (
    <div className="tab-stack">
      <section className="card" aria-label={t.cliffTitle}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start' }}>
          <div style={{ maxWidth: 620 }}>
            <h2 className="section-heading">{t.cliffTitle}</h2>
            <p className="section-sub">{t.cliffSub}</p>
          </div>

          <button
            type="button"
            className={`toggle-tile${useGracePeriod ? ' active' : ''}`}
            style={{ padding: '8px 12px' }}
            aria-pressed={useGracePeriod}
            onClick={onToggleGracePeriod}
          >
            <span className="toggle-title" style={{ fontSize: '0.8rem' }}>
              {t.cliffToggle}
            </span>
            <span className="switch-track" aria-hidden="true">
              <span className="switch-thumb" />
            </span>
          </button>
        </div>

        <div className="cliff-stats tabular">
          <div className="cliff-stat">
            <span className="cliff-stat-label">{t.graceMonths}</span>
            <span className="cliff-stat-val">
              {formatMoney(animGrace, true)}/mo
            </span>
          </div>
          <div className="cliff-stat">
            <span className="cliff-stat-label">{t.afterCliff}</span>
            <span className="cliff-stat-val">
              {formatMoney(animAfter, true)}/mo
            </span>
          </div>
          <div className="cliff-stat drop">
            <span className="cliff-stat-label">{t.month7DropLabel}</span>
            <span className="cliff-stat-val">
              -{formatMoney(animDrop)}/mo
            </span>
          </div>
        </div>

        <CashFlowChart lang={lang} sim={sim} useGracePeriod={useGracePeriod} />
      </section>

      <section className="card" aria-label={t.repaymentTitle}>
        <h3 className="section-heading">{t.repaymentTitle}</h3>
        <div className="mode-grid tabular">
          {modes.map(({ key, label }) => {
            const opt = sim.repaymentOptions[key];
            const isSelected = sim.selectedRepayment.mode === key;
            return (
              <button
                key={key}
                type="button"
                className={`mode-card${isSelected ? ' active' : ''}`}
                disabled={!opt.available}
                aria-pressed={isSelected}
                onClick={() => onRepaymentModeChange(key)}
              >
                <span className="mode-name">{label}</span>
                <span className="mode-payment">
                  {opt.available ? `${formatMoney(opt.monthlyPayment)}/mo` : '—'}
                </span>
                {opt.available && (
                  <>
                    <span className="mode-detail">
                      {t.totalCost}: {formatMoney(opt.totalCost)} · {opt.payoffMonths}{' '}
                      {t.monthsUnit}
                    </span>
                    <span className="mode-detail">
                      {t.debtFree} {opt.debtFreeYear}
                    </span>
                    {opt.interestSavedVsMinimum > 100 && (
                      <span className="mode-save">
                        {t.savesLabel} {formatMoney(opt.interestSavedVsMinimum)}
                      </span>
                    )}
                  </>
                )}
              </button>
            );
          })}
        </div>
      </section>

      <section className="card" aria-label={t.shocksTitle}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <Zap size={16} color="#d96b43" aria-hidden="true" />
          <h3 className="section-heading">{t.shocksTitle}</h3>
        </div>
        <div className="shock-grid">
          {SHOCK_EVENTS.map((ev) => {
            const active = activeShockIds.includes(ev.id);
            return (
              <button
                key={ev.id}
                type="button"
                className={`shock-chip${active ? ' active' : ''}`}
                aria-pressed={active}
                onClick={() => onToggleShock(ev.id)}
              >
                <span>
                  <strong>
                    M{ev.month} · {lang === 'en' ? ev.label : ev.labelZh}
                  </strong>
                  <span className="shock-meta">
                    {lang === 'en' ? ev.description : ev.descriptionZh}
                  </span>
                </span>
                <span className="shock-amt tabular">-{formatMoney(ev.amount)}</span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
