import { useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  Check,
  Copy,
  ExternalLink,
  Lightbulb,
  Zap,
} from 'lucide-react';
import { CITIES, CityProfile } from '../data/cities';
import {
  BudgetSimulation,
  formatMoney,
  LifestyleState,
  SHOCK_EVENTS,
} from '../engine/budgetEngine';
import { Lang, TIER_COPY, UI_TEXT } from '../i18n/translations';
import { PlanResponse, RepaymentMode } from '../types/gradbuddy';
import { CashFlowChart } from './CashFlowChart';

interface RealityDashboardProps {
  lang: Lang;
  plan: PlanResponse;
  sim: BudgetSimulation;
  city: CityProfile;
  lifestyle: LifestyleState;
  activeShockIds: string[];
  preservedAidAmount: number;
  usedTwoStepScholarshipFlow: boolean;
  isPinned: boolean;
  onCityChange: (cityId: string) => void;
  onLifestyleChange: <K extends keyof LifestyleState>(key: K, value: LifestyleState[K]) => void;
  onRepaymentModeChange: (mode: RepaymentMode) => void;
  onToggleShock: (shockId: string) => void;
  onPinScenario: () => void;
  onApplyQuickFix: () => void;
}

export function RealityDashboard({
  lang,
  plan,
  sim,
  city,
  lifestyle,
  activeShockIds,
  preservedAidAmount,
  usedTwoStepScholarshipFlow,
  isPinned,
  onCityChange,
  onLifestyleChange,
  onRepaymentModeChange,
  onToggleShock,
  onPinScenario,
  onApplyQuickFix,
}: RealityDashboardProps) {
  const t = UI_TEXT[lang];
  const [copied, setCopied] = useState(false);

  const tierInfo = TIER_COPY[sim.comfortTier][lang];
  const grossBase = Math.max(1, sim.grossMonthly);
  const segs = [
    { key: 'tax', label: lang === 'en' ? 'Taxes' : '税费', val: sim.taxesMonthly, color: '#64748b' },
    {
      key: 'loan',
      label: lang === 'en' ? 'Loans' : '学贷',
      val: sim.selectedRepayment.monthlyPayment,
      color: '#2b5b84',
    },
    { key: 'rent', label: lang === 'en' ? 'Housing' : '住房', val: sim.housingMonthly, color: '#d96b43' },
    {
      key: 'food',
      label: lang === 'en' ? 'Food & Transit' : '饮食通勤',
      val: sim.foodMonthly + sim.transitMonthly,
      color: '#d49a2a',
    },
    {
      key: 'fun',
      label: lang === 'en' ? 'Lifestyle' : '社交娱乐',
      val: sim.lifestyleMonthly,
      color: '#8f6aa8',
    },
    {
      key: 'save',
      label: lang === 'en' ? 'Savings' : '结余储蓄',
      val: Math.max(0, sim.surplusMonthly),
      color: '#1e7f5c',
    },
  ];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(plan.link.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored in restricted clipboard contexts
    }
  };

  const modes: Array<{ key: RepaymentMode; label: string }> = [
    { key: 'recommended', label: t.modeRecommended },
    { key: 'lowest_fixed', label: t.modeLowestFixed },
    { key: 'minimum', label: t.modeMinimum },
  ];

  const collegeYears = plan.headline?.breakdown?.college_years ?? [];
  const showQuickFix =
    sim.comfortTier === 'red' || sim.comfortTier === 'paycheck' || sim.comfortTier === 'tight';

  return (
    <div className="dashboard-stack">
      {plan.outcome.kind === 'no-plan' && (
        <div role="status" className="notice-banner warn">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertTriangle size={18} aria-hidden="true" />
            <span>
              <strong>{t.noPlanTitle}.</strong>{' '}
              {lang === 'en'
                ? 'Showing the lowest fixed payment estimate so you can still test life affordability.'
                : '已自动切换到最低固定月供方案，方便继续模拟毕业生活压力。'}
            </span>
          </div>
        </div>
      )}

      {/* Verdict & KPIs */}
      <section className="card verdict-card" aria-label={tierInfo.label}>
        <div className="verdict-top">
          <div>
            <span className={`tier-chip tier-${sim.comfortTier}`}>
              {tierInfo.label} · {city.name}, {city.state}
            </span>
            <h2 className="verdict-title">{tierInfo.headline}</h2>
            <p className="verdict-desc">
              {tierInfo.summary}{' '}
              <span style={{ color: 'var(--ink)', fontWeight: 600 }}>
                {plan.context.college_name} · {plan.person.major}
              </span>
            </p>
          </div>
          <div className="verdict-actions">
            <button
              type="button"
              className={`secondary-btn${isPinned ? ' solid' : ''}`}
              onClick={onPinScenario}
            >
              {isPinned ? <Check size={15} aria-hidden="true" /> : <Bookmark size={15} aria-hidden="true" />}
              <span>{isPinned ? t.pinned : t.pinCompare}</span>
            </button>
          </div>
        </div>

        <div className="kpi-grid tabular">
          <div className="kpi-tile">
            <span className="kpi-label">{t.kpiTakeHome}</span>
            <span className="kpi-value">{formatMoney(sim.netTakeHomeMonthly)}</span>
            <span className="kpi-meta">
              {formatMoney(sim.grossAnnual)}/yr · {Math.round(sim.effectiveTaxRate * 100)}% tax
            </span>
          </div>
          <div className="kpi-tile">
            <span className="kpi-label">{t.kpiLoan}</span>
            <span className="kpi-value">{formatMoney(sim.selectedRepayment.monthlyPayment)}</span>
            <span className="kpi-meta">
              {Math.round(sim.loanToTakeHomePct)}% of take-home · {t.debtFree}{' '}
              {sim.selectedRepayment.debtFreeYear}
            </span>
          </div>
          <div className="kpi-tile">
            <span className="kpi-label">{t.kpiLiving}</span>
            <span className="kpi-value">{formatMoney(sim.livingCostsMonthly)}</span>
            <span className="kpi-meta">
              Rent {formatMoney(sim.housingMonthly)} ({Math.round(sim.rentToTakeHomePct)}%)
            </span>
          </div>
          <div className={`kpi-tile ${sim.surplusMonthly >= 0 ? 'positive' : 'negative'}`}>
            <span className="kpi-label">{t.kpiSurplus}</span>
            <span className="kpi-value">{formatMoney(sim.surplusMonthly, true)}</span>
            <span className="kpi-meta">
              {Math.round(sim.savingsRate * 100)}% {lang === 'en' ? 'savings rate' : '储蓄率'}
            </span>
          </div>
        </div>

        <div>
          <div className="bar-card-title">
            <span>{t.paycheckTitle}</span>
            <span className="tabular" style={{ fontWeight: 500, color: 'var(--muted)' }}>
              {formatMoney(sim.grossMonthly)} {t.moUnit} gross
            </span>
          </div>
          <div className="stacked-bar" role="img" aria-label={t.paycheckTitle}>
            {segs.map((s) => (
              <div
                key={s.key}
                className="bar-seg"
                title={`${s.label}: ${formatMoney(s.val)}`}
                style={{
                  width: `${Math.max(0, (s.val / grossBase) * 100)}%`,
                  background: s.color,
                }}
              />
            ))}
          </div>
          <div className="bar-legend tabular">
            {segs.map((s) => (
              <span key={s.key} className="legend-item">
                <span className="legend-dot" style={{ background: s.color }} aria-hidden="true" />
                <span>
                  {s.label}: <strong>{formatMoney(s.val)}</strong>
                </span>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Repayment Mode Switcher */}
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
                  {opt.available ? `${formatMoney(opt.monthlyPayment)}${t.moUnit}` : '—'}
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

      {/* Gamified City & Lifestyle Simulator */}
      <section className="card" aria-label={t.cityTitle}>
        <div className="sim-header">
          <div>
            <h3 className="section-heading">{t.cityTitle}</h3>
            <p className="section-sub">{lang === 'en' ? city.costNote : city.costNoteZh}</p>
          </div>
          <div className="field city-select-wrap">
            <label htmlFor="target-city">{t.citySelectLabel}</label>
            <select
              id="target-city"
              className="select"
              value={city.id}
              onChange={(e) => onCityChange(e.target.value)}
            >
              {CITIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}, {c.state} ({(c.stateTaxRate * 100).toFixed(1)}% tax)
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="choice-grid">
          <fieldset className="choice-group">
            <legend className="choice-legend">{t.housingPick}</legend>
            <div className="segmented">
              {(['family', 'roommates', 'solo'] as const).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  className={`seg-btn${lifestyle.housing === opt ? ' active' : ''}`}
                  aria-pressed={lifestyle.housing === opt}
                  onClick={() => onLifestyleChange('housing', opt)}
                >
                  {opt === 'family' ? t.familyOpt : opt === 'roommates' ? t.roommatesOpt : t.soloOpt}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="choice-group">
            <legend className="choice-legend">{t.foodPick}</legend>
            <div className="segmented">
              {(['cook', 'balanced', 'dining'] as const).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  className={`seg-btn${lifestyle.food === opt ? ' active' : ''}`}
                  aria-pressed={lifestyle.food === opt}
                  onClick={() => onLifestyleChange('food', opt)}
                >
                  {opt === 'cook' ? t.cookOpt : opt === 'balanced' ? t.balancedOpt : t.diningOpt}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="choice-group">
            <legend className="choice-legend">{t.transitPick}</legend>
            <div className="segmented">
              {(['transit', 'car'] as const).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  className={`seg-btn${lifestyle.transit === opt ? ' active' : ''}`}
                  aria-pressed={lifestyle.transit === opt}
                  onClick={() => onLifestyleChange('transit', opt)}
                >
                  {opt === 'transit' ? t.transitOpt : t.carOpt}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="choice-group">
            <legend className="choice-legend">{t.lifestylePick}</legend>
            <div className="segmented">
              {(['minimal', 'balanced', 'social'] as const).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  className={`seg-btn${lifestyle.lifestyle === opt ? ' active' : ''}`}
                  aria-pressed={lifestyle.lifestyle === opt}
                  onClick={() => onLifestyleChange('lifestyle', opt)}
                >
                  {opt === 'minimal' ? t.minimalOpt : opt === 'balanced' ? t.balancedOpt : t.socialOpt}
                </button>
              ))}
            </div>
          </fieldset>
        </div>

        <div className="shocks-block">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.84rem', fontWeight: 700 }}>
            <Zap size={15} color="#d96b43" aria-hidden="true" />
            <span>{t.shocksTitle}</span>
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
        </div>

        <CashFlowChart lang={lang} sim={sim} />
      </section>

      {/* Advisor & GradBuddy Details */}
      <section className="card advisor-box" aria-label={t.advisorTitle}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Lightbulb size={18} color="#d96b43" aria-hidden="true" />
          <h3 className="section-heading">{t.advisorTitle}</h3>
        </div>
        <p className="advisor-lead">{plan.explanation.title}</p>
        <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--muted)' }}>
          {plan.explanation.lead}
        </p>

        <ul className="advisor-list">
          {plan.explanation.details.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
          {usedTwoStepScholarshipFlow && (
            <li>
              {lang === 'en'
                ? `Preserved GradBuddy's ${formatMoney(preservedAidAmount)}/yr estimated aid while stacking your external scholarship.`
                : `已自动保留 GradBuddy 预估的 ${formatMoney(preservedAidAmount)}/年助学金，并成功叠加你的外部奖学金。`}
            </li>
          )}
          {sim.rentToTakeHomePct > 35 && (
            <li>
              {lang === 'en'
                ? `Housing eats ${Math.round(sim.rentToTakeHomePct)}% of your take-home pay in ${city.name}. Switching to roommates saves ${formatMoney(city.soloRent - city.roommateRent)}/mo.`
                : `你在 ${city.name} 的房租占了税后收入的 ${Math.round(sim.rentToTakeHomePct)}%。切换为合租每月可省 ${formatMoney(city.soloRent - city.roommateRent)}。`}
            </li>
          )}
        </ul>

        {showQuickFix && (
          <button type="button" className="secondary-btn solid fix-cta" onClick={onApplyQuickFix}>
            {t.applyFixBtn}
          </button>
        )}

        {collegeYears.length > 0 && (
          <div className="table-scroll">
            <table className="data-table tabular">
              <caption>{t.borrowingTitle}</caption>
              <thead>
                <tr>
                  <th scope="col">{t.colYear}</th>
                  <th scope="col">{t.colCost}</th>
                  <th scope="col">{t.colGrants}</th>
                  <th scope="col">{t.colFamilyWork}</th>
                  <th scope="col">{t.colBorrowed}</th>
                </tr>
              </thead>
              <tbody>
                {collegeYears.map((yr, idx) => (
                  <tr key={idx}>
                    <th scope="row">
                      {lang === 'en' ? `Year ${idx + 1}` : `第 ${idx + 1} 年`}
                    </th>
                    <td>{formatMoney(yr.cost)}</td>
                    <td style={{ color: 'var(--emerald)' }}>-{formatMoney(yr.grants)}</td>
                    <td>-{formatMoney(yr.family + yr.work + yr.parents)}</td>
                    <td>
                      <strong>{formatMoney(yr.borrowed)}</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="gradbuddy-bar">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <a
              href={plan.link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="secondary-btn solid"
            >
              <span>{t.openGradBuddy}</span>
              <ExternalLink size={14} aria-hidden="true" />
            </a>
            <button type="button" className="secondary-btn" onClick={handleCopy}>
              {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
              <span>{copied ? t.copied : t.copyLink}</span>
            </button>
          </div>
          <span className="partner-tag">{t.partnerBadge}</span>
        </div>
      </section>
    </div>
  );
}
