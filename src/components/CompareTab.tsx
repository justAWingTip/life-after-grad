import { ArrowRightLeft, Award, Loader2, RefreshCw, Sparkles, Trash2 } from 'lucide-react';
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
  const weeklyDiff = bSim.weeklyFreeCash - aSim.weeklyFreeCash;
  const minDiff = aSim.workForLoanMinutes - bSim.workForLoanMinutes;
  const yrDiff = aSim.freedomDay.debtFreeAge - bSim.freedomDay.debtFreeAge;
  const aWins = weeklyDiff < -5;
  const tied = Math.abs(weeklyDiff) <= 5 && Math.abs(minDiff) <= 5;

  if (lang === 'zh') {
    if (tied) {
      return `${aName} 与 ${bName} 在 22 岁的生活体感非常接近，可以更放心按校园氛围和专业资源挑。`;
    }
    if (aWins) {
      return `目前还是 ${aName} 更宽裕：每周比 ${bName} 多出约 ${formatMoney(
        Math.abs(weeklyDiff)
      )}，每天少替学贷白干 ${Math.abs(minDiff)} 分钟。`;
    }
    const parts: string[] = [];
    if (Math.abs(weeklyDiff) > 5) parts.push(`每周多出 ${formatMoney(Math.abs(weeklyDiff))}`);
    if (minDiff > 5) parts.push(`每天早 ${minDiff} 分钟给自己赚钱`);
    if (yrDiff > 0) parts.push(`早 ${yrDiff} 年还清学贷`);
    const leaseFlip =
      !aSim.landlordCheck.exempt &&
      !aSim.landlordCheck.passed &&
      (bSim.landlordCheck.exempt || bSim.landlordCheck.passed);
    if (leaseFlip) parts.push('而且 22 岁能自己签租约');
    return `比起 ${aName}，换去 ${bName} 能让你${parts.join('、')}。5 月 1 日前问问自己：一件名校卫衣值不值这笔差价？`;
  }

  if (tied) {
    return `${aName} and ${bName} feel almost identical at 22 — pick the campus where you'll actually thrive.`;
  }
  if (aWins) {
    const minPart =
      Math.abs(minDiff) > 0
        ? ` and ${Math.abs(minDiff)} fewer loan minutes per morning`
        : '';
    return `${aName} actually leaves you freer right now: +${formatMoney(
      Math.abs(weeklyDiff)
    )}/wk more breathing room than ${bName}${minPart}.`;
  }
  const parts: string[] = [];
  if (Math.abs(weeklyDiff) > 5) parts.push(`${formatMoney(Math.abs(weeklyDiff))}/wk more free cash`);
  if (minDiff > 5) parts.push(`${minDiff} min earlier earning for yourself`);
  if (yrDiff > 0) parts.push(`debt-free ${yrDiff} yr${yrDiff > 1 ? 's' : ''} sooner`);
  const leaseFlip =
    !aSim.landlordCheck.exempt &&
    !aSim.landlordCheck.passed &&
    (bSim.landlordCheck.exempt || bSim.landlordCheck.passed);
  if (leaseFlip) parts.push('able to sign your own lease');
  return `Choosing ${bName} over ${aName} gives you ${parts.join(', ')}. Before May 1, ask yourself: is the hoodie worth that trade?`;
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
      {/* Honest Tradeoff Banner */}
      <section className="card vs-banner" aria-label={t.compareBannerKicker}>
        <div className="vs-kicker">
          <Sparkles size={14} aria-hidden="true" />
          <span>{t.compareBannerKicker}</span>
        </div>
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
          <p className="vs-headline" style={{ color: 'var(--muted)' }}>
            {lang === 'en'
              ? 'Pulling a real comparison school from GradBuddy…'
              : '正在从 GradBuddy 实时拉取对照学校…'}
          </p>
        ) : (
          <p className="vs-headline" style={{ color: 'var(--muted)' }}>
            {lang === 'en'
              ? 'Pick any second college below to compare your age-22 life side by side.'
              : '在右侧任意选一所学校，直接横向对比 22 岁真实生活差距。'}
          </p>
        )}
      </section>

      {/* Side-by-Side Face-Off */}
      <div className="vs-grid">
        {/* Option A */}
        <section className="card vs-card" aria-label={t.compareOptA}>
          <span className="vs-badge">{t.compareOptA}</span>
          <h2 className="vs-school-title">{primaryPlan.context.college_name}</h2>
          <p className="vs-school-sub tabular">
            {primaryPlan.person.major} · {primaryPlan.context.state} ·{' '}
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
        <section className="card vs-card reality-side" aria-label={t.compareOptB}>
          <div className="vs-head-row">
            <span className="vs-badge alt">{t.compareOptB}</span>
            <button
              type="button"
              className="pill-btn"
              style={{ minBlockSize: 28, padding: '0 10px', fontSize: '0.74rem' }}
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
                className="pill-btn"
                style={{ minBlockSize: 28, padding: '0 10px', fontSize: '0.74rem' }}
                onClick={onRetryCompare}
              >
                <RefreshCw size={12} aria-hidden="true" />
              </button>
            </div>
          )}

          {loadingCompare && !compareSim ? (
            <div className="loading-state" style={{ minHeight: 190 }}>
              <Loader2 size={18} className="spin" aria-hidden="true" />
              <span>{t.updatingBtn}</span>
            </div>
          ) : comparePlan && compareSim ? (
            <>
              <p className="vs-school-sub tabular" style={{ marginTop: 2 }}>
                {comparePlan.context.college_name} · {comparePlan.context.state} ·{' '}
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
                className="btn-secondary solid"
                style={{ width: '100%', marginTop: 6 }}
                onClick={onSwapToCompare}
              >
                <ArrowRightLeft size={14} aria-hidden="true" />
                <span>{t.switchMainBtn}</span>
              </button>
            </>
          ) : null}
        </section>
      </div>

      {/* Saved Shortlist (up to 3) */}
      <section className="card" aria-label={t.shortlistTitle}>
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
              <Trash2 size={14} aria-hidden="true" />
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
                      className="pill-btn"
                      style={{ minBlockSize: 28, padding: '0 9px', fontSize: '0.73rem' }}
                      onClick={() => onRemovePin(item.id)}
                    >
                      {t.remove}
                    </button>
                  </div>

                  {(isBestCash || isLowestInt) && (
                    <div className="winner-row">
                      {isBestCash && (
                        <span className="winner-badge">
                          <Award size={11} aria-hidden="true" />
                          <span>{lang === 'en' ? 'Best Cash Flow' : '最优现金流'}</span>
                        </span>
                      )}
                      {isLowestInt && (
                        <span className="winner-badge">
                          <Award size={11} aria-hidden="true" />
                          <span>{lang === 'en' ? 'Lowest Interest' : '最低利息'}</span>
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
