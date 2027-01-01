import { ArrowRightLeft, Loader2, RefreshCw, Trash2 } from 'lucide-react';
import { US_STATES } from '../data/cities';
import { BudgetSimulation, formatMoney } from '../engine/budgetEngine';
import { Lang, UI_TEXT } from '../i18n/translations';
import {
  CollegeSummary,
  MajorSummary,
  PlanResponse,
  StudentInput,
} from '../types/gradbuddy';

export interface PinnedScenario {
  id: string;
  label: string;
  cityLabel: string;
  repaymentLabel: string;
  weeklyFreeCash: number;
  ownPaycheckTime: string;
  landlordStatus: string;
  borrowed: number;
  totalInterest: number;
  debtFreeYear: number;
}

interface CompareTabProps {
  lang: Lang;
  homeState: string;
  primaryPlan: PlanResponse;
  primarySim: BudgetSimulation;
  compareInput: StudentInput;
  comparePlan: PlanResponse | null;
  compareSim: BudgetSimulation | null;
  compareColleges: CollegeSummary[];
  compareMajors: MajorSummary[];
  loadingCompare: boolean;
  compareError: string | null;
  onCompareStateChange: (stateCode: string) => void;
  onCompareCollegeChange: (collegeId: string) => void;
  onCompareMajorChange: (majorName: string) => void;
  onAutoInStatePublic: () => void;
  onRetryCompare: () => void;
  onSwapToCompare: () => void;
  pinned: PinnedScenario[];
  onRemovePin: (id: string) => void;
  onClearPins: () => void;
}

function getTradeoffLine(
  aName: string,
  aSim: BudgetSimulation,
  bName: string,
  bSim: BudgetSimulation,
  lang: Lang
): string {
  const weeklyDiff = aSim.weeklyFreeCash - bSim.weeklyFreeCash;
  const minutesEarlier = bSim.workForLoanMinutes - aSim.workForLoanMinutes;
  const yearsEarlier = bSim.freedomDay.debtFreeAge - aSim.freedomDay.debtFreeAge;
  const parts: string[] = [];

  if (Math.abs(weeklyDiff) > 5) {
    const [school, otherSchool] = weeklyDiff > 0 ? [aName, bName] : [bName, aName];
    const amount = formatMoney(Math.abs(weeklyDiff));
    parts.push(lang === 'en'
      ? `${school} leaves you with ${amount} more per week than ${otherSchool}.`
      : `选 ${school}，每周比选 ${otherSchool} 多剩 ${amount}。`);
  }

  if (Math.abs(minutesEarlier) > 5) {
    const school = minutesEarlier > 0 ? aName : bName;
    const minutes = Math.abs(minutesEarlier);
    parts.push(lang === 'en'
      ? `With ${school}, you start earning for yourself ${minutes} minutes earlier each workday.`
      : `选 ${school}，每个工作日能早 ${minutes} 分钟为自己赚钱。`);
  }

  if (yearsEarlier !== 0) {
    const school = yearsEarlier > 0 ? aName : bName;
    const years = Math.abs(yearsEarlier);
    parts.push(lang === 'en'
      ? `With ${school}, you pay off student loans ${years} ${years === 1 ? 'year' : 'years'} sooner.`
      : `选 ${school}，能早 ${years} 年还清学贷。`);
  }

  const aLease = aSim.landlordCheck;
  const bLease = bSim.landlordCheck;
  if (!aLease.exempt && !bLease.exempt && aLease.passed !== bLease.passed) {
    const school = aLease.passed ? aName : bName;
    parts.push(lang === 'en'
      ? `With ${school}, you meet the modeled income requirement to rent on your own.`
      : `选 ${school}，你的收入能达到模拟中的独立租房门槛。`);
  }

  if (parts.length > 0) return parts.join(lang === 'en' ? ' ' : '');
  return lang === 'en'
    ? `${aName} and ${bName} look similar on these measures at age 22.`
    : `${aName} 与 ${bName} 在这些 22 岁生活指标上差距很小。`;
}

export function CompareTab({
  lang,
  homeState,
  primaryPlan,
  primarySim,
  compareInput,
  comparePlan,
  compareSim,
  compareColleges,
  compareMajors,
  loadingCompare,
  compareError,
  onCompareStateChange,
  onCompareCollegeChange,
  onCompareMajorChange,
  onAutoInStatePublic,
  onRetryCompare,
  onSwapToCompare,
  pinned,
  onRemovePin,
  onClearPins,
}: CompareTabProps) {
  const t = UI_TEXT[lang];

  const moveOutLabel = (sim: BudgetSimulation) =>
    sim.landlordCheck.exempt
      ? t.qMoveOutExempt
      : sim.landlordCheck.passed
        ? t.qMoveOutPass
        : t.qMoveOutFail;

  const quitLabel = (sim: BudgetSimulation) =>
    sim.milestones.safetyNetMonths === null
      ? t.cantSave
      : `${sim.milestones.safetyNetMonths} ${t.monthsUnit}`;

  const bestShortlistCash =
    pinned.length >= 2 ? Math.max(...pinned.map((p) => p.weeklyFreeCash)) : null;
  const lowestShortlistInt =
    pinned.length >= 2 ? Math.min(...pinned.map((p) => p.totalInterest)) : null;

  const aMoveOk = primarySim.landlordCheck.exempt || primarySim.landlordCheck.passed;
  const bMoveOk = compareSim
    ? compareSim.landlordCheck.exempt || compareSim.landlordCheck.passed
    : false;

  const aQuitMonths = primarySim.milestones.safetyNetMonths ?? Infinity;
  const bQuitMonths = compareSim?.milestones.safetyNetMonths ?? Infinity;

  return (
    <div className="tab-stack">
      {/* Dark Ink Verdict Anchor Banner */}
      <section className="ink-banner" aria-label={t.compareBannerKicker}>
        <span className="ink-eyebrow mono">{t.compareBannerKicker}</span>
        {comparePlan && compareSim ? (
          <p className="vs-headline">
            {getTradeoffLine(
              primaryPlan.context.college_name,
              primarySim,
              comparePlan.context.college_name,
              compareSim,
              lang
            )}
          </p>
        ) : loadingCompare ? (
          <p className="vs-headline muted">
            {lang === 'en'
              ? 'Pulling a real comparison school from GradBuddy…'
              : '正在从 GradBuddy 实时拉取对照学校…'}
          </p>
        ) : (
          <p className="vs-headline muted">
            {lang === 'en'
              ? 'Pick any second college below to compare your age-22 life side by side.'
              : '在右侧任意选一所学校，直接横向对比 22 岁真实生活差距。'}
          </p>
        )}
      </section>

      {/* Side-by-Side Face-Off */}
      <div className="vs-grid">
        {/* Option A */}
        <section className="sheet vs-card" aria-label={t.compareOptA}>
          <span className="mono-label">{t.compareOptA}</span>
          <h2 className="vs-school-title">{primaryPlan.context.college_name}</h2>
          <p className="vs-school-sub tabular">
            {[primaryPlan.person.major, primaryPlan.defaults?.college?.state].filter(Boolean).join(' · ')} ·{' '}
            {formatMoney(primarySim.grossAnnual)}/yr{' '}
            {lang === 'en' ? 'est. start' : '预估起薪'}
          </p>

          <div className="vs-rows tabular">
            <div className={`vs-row${compareSim && aMoveOk && !bMoveOk ? ' vs-win' : ''}`}>
              <span className="vs-row-label">{t.rowMoveOut}</span>
              <span className={`vs-row-val ${aMoveOk ? 'pass' : 'fail'}`}>
                {moveOutLabel(primarySim)}
              </span>
            </div>
            <div
              className={`vs-row${
                compareSim && primarySim.workForLoanMinutes + 5 < compareSim.workForLoanMinutes
                  ? ' vs-win'
                  : ''
              }`}
            >
              <span className="vs-row-label">{t.rowClock}</span>
              <span className="vs-row-val">{primarySim.ownPaycheckTime}</span>
            </div>
            <div
              className={`vs-row${
                compareSim && primarySim.weeklyFreeCash > compareSim.weeklyFreeCash + 5
                  ? ' vs-win'
                  : ''
              }`}
            >
              <span className="vs-row-label">{t.rowWeekly}</span>
              <span
                className={`vs-row-val ${primarySim.weeklyFreeCash >= 0 ? 'pass' : 'fail'}`}
              >
                {formatMoney(primarySim.weeklyFreeCash, true)}/wk
              </span>
            </div>
            <div className={`vs-row${compareSim && aQuitMonths < bQuitMonths ? ' vs-win' : ''}`}>
              <span className="vs-row-label">{t.rowQuit}</span>
              <span className="vs-row-val">{quitLabel(primarySim)}</span>
            </div>
            <div
              className={`vs-row${
                compareSim &&
                primarySim.selectedRepayment.totalBorrowed + 500 <
                  compareSim.selectedRepayment.totalBorrowed
                  ? ' vs-win'
                  : ''
              }`}
            >
              <span className="vs-row-label">{t.rowBorrowed}</span>
              <span className="vs-row-val">
                {formatMoney(primarySim.selectedRepayment.totalBorrowed)}
              </span>
            </div>
            <div
              className={`vs-row${
                compareSim &&
                primarySim.selectedRepayment.totalCost + 500 <
                  compareSim.selectedRepayment.totalCost
                  ? ' vs-win'
                  : ''
              }`}
            >
              <span className="vs-row-label">{t.rowDebtFree}</span>
              <span className="vs-row-val">
                {primarySim.freedomDay.isDebtFreeAtGrad
                  ? lang === 'en'
                    ? 'Age 22 ($0)'
                    : '22 岁 ($0)'
                  : `${lang === 'en' ? 'Age' : ''} ${primarySim.freedomDay.debtFreeAge}${
                      lang === 'zh' ? ' 岁' : ''
                    } · ${formatMoney(primarySim.selectedRepayment.totalCost)}`}
              </span>
            </div>
          </div>
        </section>

        {/* Option B */}
        <section className="sheet vs-card reality-side" aria-label={t.compareOptB}>
          <div className="vs-head-row">
            <span className="mono-label accent-ink">{t.compareOptB}</span>
            <button
              type="button"
              className="btn-secondary"
              style={{ minBlockSize: 28, padding: '0 10px', fontSize: '0.73rem' }}
              disabled={loadingCompare}
              onClick={onAutoInStatePublic}
            >
              {t.autoPublicBtn} ({homeState})
            </button>
          </div>

          <div className="vs-picker-grid">
            <div className="mini-field">
              <label htmlFor="cmp-state">{t.stateLabel}</label>
              <select
                id="cmp-state"
                className="select"
                value={compareInput.collegeState}
                onChange={(e) => onCompareStateChange(e.target.value)}
              >
                {US_STATES.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.code}
                  </option>
                ))}
              </select>
            </div>
            <div className="mini-field">
              <label htmlFor="cmp-college">{t.collegeLabel}</label>
              <select
                id="cmp-college"
                className="select"
                value={compareInput.collegeId}
                disabled={compareColleges.length === 0}
                onChange={(e) => onCompareCollegeChange(e.target.value)}
              >
                {compareColleges.length === 0 && <option>…</option>}
                {compareColleges.map((c) => (
                  <option key={c.unit_id} value={c.unit_id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="mini-field" style={{ gridColumn: '1 / -1' }}>
              <label htmlFor="cmp-major">{t.majorLabel}</label>
              <select
                id="cmp-major"
                className="select"
                value={compareInput.major}
                disabled={compareMajors.length === 0}
                onChange={(e) => onCompareMajorChange(e.target.value)}
              >
                {compareMajors.length === 0 && <option>…</option>}
                {compareMajors.map((m) => (
                  <option key={`${m.cip_code}-${m.name}`} value={m.name}>
                    {m.at_school ? '★ ' : ''}
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {compareError && (
            <div role="alert" className="notice-banner error" style={{ padding: '8px 10px', fontSize: '0.8rem' }}>
              <span>{compareError}</span>
              <button
                type="button"
                className="btn-ghost-icon"
                aria-label="Retry"
                onClick={onRetryCompare}
              >
                <RefreshCw size={13} strokeWidth={1.6} aria-hidden="true" />
              </button>
            </div>
          )}

          {loadingCompare && !compareSim ? (
            <div className="loading-state" style={{ minHeight: 190 }}>
              <Loader2 size={16} className="spin" aria-hidden="true" />
              <span>{t.updatingBtn}</span>
            </div>
          ) : comparePlan && compareSim ? (
            <>
              <p className="vs-school-sub tabular" style={{ marginTop: 2 }}>
                {[comparePlan.context.college_name, comparePlan.defaults?.college?.state].filter(Boolean).join(' · ')} ·{' '}
                {formatMoney(compareSim.grossAnnual)}/yr{' '}
                {lang === 'en' ? 'est. start' : '预估起薪'}
              </p>

              <div className={`vs-rows tabular${loadingCompare ? ' dimming' : ''}`}>
                <div className={`vs-row${bMoveOk && !aMoveOk ? ' vs-win' : ''}`}>
                  <span className="vs-row-label">{t.rowMoveOut}</span>
                  <span className={`vs-row-val ${bMoveOk ? 'pass' : 'fail'}`}>
                    {moveOutLabel(compareSim)}
                  </span>
                </div>
                <div
                  className={`vs-row${
                    compareSim.workForLoanMinutes + 5 < primarySim.workForLoanMinutes
                      ? ' vs-win'
                      : ''
                  }`}
                >
                  <span className="vs-row-label">{t.rowClock}</span>
                  <span className="vs-row-val">{compareSim.ownPaycheckTime}</span>
                </div>
                <div
                  className={`vs-row${
                    compareSim.weeklyFreeCash > primarySim.weeklyFreeCash + 5 ? ' vs-win' : ''
                  }`}
                >
                  <span className="vs-row-label">{t.rowWeekly}</span>
                  <span
                    className={`vs-row-val ${compareSim.weeklyFreeCash >= 0 ? 'pass' : 'fail'}`}
                  >
                    {formatMoney(compareSim.weeklyFreeCash, true)}/wk
                  </span>
                </div>
                <div className={`vs-row${bQuitMonths < aQuitMonths ? ' vs-win' : ''}`}>
                  <span className="vs-row-label">{t.rowQuit}</span>
                  <span className="vs-row-val">{quitLabel(compareSim)}</span>
                </div>
                <div
                  className={`vs-row${
                    compareSim.selectedRepayment.totalBorrowed + 500 <
                    primarySim.selectedRepayment.totalBorrowed
                      ? ' vs-win'
                      : ''
                  }`}
                >
                  <span className="vs-row-label">{t.rowBorrowed}</span>
                  <span className="vs-row-val">
                    {formatMoney(compareSim.selectedRepayment.totalBorrowed)}
                  </span>
                </div>
                <div
                  className={`vs-row${
                    compareSim.selectedRepayment.totalCost + 500 <
                    primarySim.selectedRepayment.totalCost
                      ? ' vs-win'
                      : ''
                  }`}
                >
                  <span className="vs-row-label">{t.rowDebtFree}</span>
                  <span className="vs-row-val">
                    {compareSim.freedomDay.isDebtFreeAtGrad
                      ? lang === 'en'
                        ? 'Age 22 ($0)'
                        : '22 岁 ($0)'
                      : `${lang === 'en' ? 'Age' : ''} ${compareSim.freedomDay.debtFreeAge}${
                          lang === 'zh' ? ' 岁' : ''
                        } · ${formatMoney(compareSim.selectedRepayment.totalCost)}`}
                  </span>
                </div>
              </div>

              <button
                type="button"
                className="btn-primary"
                style={{ width: '100%', marginTop: 6 }}
                onClick={onSwapToCompare}
              >
                <ArrowRightLeft size={14} strokeWidth={1.6} aria-hidden="true" />
                <span>{t.switchMainBtn}</span>
              </button>
            </>
          ) : null}
        </section>
      </div>

      {/* Saved Shortlist (up to 3) */}
      <section className="sheet" aria-label={t.shortlistTitle}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <div>
            <h2 className="section-heading">{t.shortlistTitle}</h2>
            <p className="section-sub">{t.shortlistSub}</p>
          </div>
          {pinned.length > 0 && (
            <button type="button" className="btn-secondary" onClick={onClearPins}>
              <Trash2 size={13} strokeWidth={1.6} aria-hidden="true" />
              <span>{t.clearAll}</span>
            </button>
          )}
        </div>

        {pinned.length > 0 && (
          <div className="compare-grid tabular">
            {pinned.map((item) => {
              const isBestCash =
                bestShortlistCash !== null && item.weeklyFreeCash === bestShortlistCash;
              const isLowestInt =
                lowestShortlistInt !== null && item.totalInterest === lowestShortlistInt;
              return (
                <div key={item.id} className="compare-col">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 8,
                      alignItems: 'flex-start',
                    }}
                  >
                    <div>
                      <strong style={{ fontSize: '0.9rem' }}>{item.label}</strong>
                      <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>
                        {item.cityLabel} · {item.repaymentLabel}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="nav-link-btn mono"
                      style={{ fontSize: '0.72rem' }}
                      onClick={() => onRemovePin(item.id)}
                    >
                      {t.remove}
                    </button>
                  </div>

                  {(isBestCash || isLowestInt) && (
                    <div className="winner-row">
                      {isBestCash && (
                        <span className="winner-badge mono">
                          {lang === 'en' ? 'BEST CASH FLOW' : '最优现金流'}
                        </span>
                      )}
                      {isLowestInt && (
                        <span className="winner-badge mono">
                          {lang === 'en' ? 'LOWEST INTEREST' : '最低利息'}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="compare-metrics">
                    <div>
                      <span className="compare-metric-label">{t.rowWeekly}</span>
                      <span
                        className="compare-metric-val"
                        style={{
                          color: item.weeklyFreeCash >= 0 ? 'var(--emerald)' : 'var(--coral)',
                        }}
                      >
                        {formatMoney(item.weeklyFreeCash, true)}/wk
                      </span>
                    </div>
                    <div>
                      <span className="compare-metric-label">{t.rowClock}</span>
                      <span className="compare-metric-val">{item.ownPaycheckTime}</span>
                    </div>
                    <div>
                      <span className="compare-metric-label">{t.rowMoveOut}</span>
                      <span className="compare-metric-val">{item.landlordStatus}</span>
                    </div>
                    <div>
                      <span className="compare-metric-label">{t.colBorrowed}</span>
                      <span className="compare-metric-val">{formatMoney(item.borrowed)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
