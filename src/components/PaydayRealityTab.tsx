import { useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Briefcase,
  Car,
  Check,
  ChevronDown,
  Clock,
  Home,
  Plane,
  Sparkles,
  Sunrise,
  UtensilsCrossed,
} from 'lucide-react';
import { CITIES, CityProfile } from '../data/cities';
import {
  BudgetSimulation,
  computeReclaimedDelta,
  formatMoney,
  LifestyleState,
} from '../engine/budgetEngine';
import { useAnimatedNumber } from '../hooks/useAnimatedNumber';
import { Lang, TIER_COPY, UI_TEXT } from '../i18n/translations';
import { PlanResponse, StudentInput } from '../types/gradbuddy';

interface PaydayRealityTabProps {
  lang: Lang;
  plan: PlanResponse;
  sim: BudgetSimulation;
  baselineSim: BudgetSimulation | null;
  input: StudentInput;
  submitting: boolean;
  city: CityProfile;
  lifestyle: LifestyleState;
  isPinned: boolean;
  onCityChange: (cityId: string) => void;
  onLifestyleChange: <K extends keyof LifestyleState>(key: K, value: LifestyleState[K]) => void;
  onToggleActionMove: (
    field: 'workContribution' | 'externalScholarship' | 'parentContribution',
    targetAmount: number
  ) => void;
  onToggleCommuteHome: () => void;
  onPinScenario: () => void;
  onOpenCompare: () => void;
}

function getHeroVerdict(sim: BudgetSimulation, lang: Lang): string {
  const clock = sim.ownPaycheckTime;
  const needCosigner = !sim.landlordCheck.exempt && !sim.landlordCheck.passed;

  if (lang === 'zh') {
    if (sim.weeklyFreeCash < 0) {
      return needCosigner
        ? `22 岁每月都在倒贴，租房还得求爸妈担保——先别急着签字。`
        : `还没到周五晚上就已透支 ${formatMoney(Math.abs(sim.weeklyFreeCash))}/周，第一年很难喘气。`;
    }
    if (needCosigner) {
      return `大学毕业第一年，你可能还得请爸妈做租房担保，而且每天白干到 ${clock} 才算给自己赚钱。`;
    }
    if (sim.walkAwayStatus === 'trapped') {
      return `能搬出去住，但学贷压得你几乎攒不下底气——遇到讨厌的工作也不太敢辞。`;
    }
    if (sim.comfortTier === 'thriving' || sim.comfortTier === 'comfortable') {
      return `能自己租房、周末敢赴约，每天 ${clock} 之后赚的钱就真属于你了。`;
    }
    return `账面勉强打平，但每天得先替学贷干到 ${clock}，一碰急事就会慌。`;
  }

  if (sim.weeklyFreeCash < 0) {
    return needCosigner
      ? `At 22, you'd be short every single month — and still need a parent to cosign your apartment.`
      : `Before Friday even starts, you're ${formatMoney(Math.abs(sim.weeklyFreeCash))}/wk in the red.`;
  }
  if (needCosigner) {
    return `Even with a full-time job at 22, landlords may still ask your parents to cosign — and you work until ${clock} just for loans.`;
  }
  if (sim.walkAwayStatus === 'trapped') {
    return `You can move out on your own, but loans make it scary to ever quit a bad first job.`;
  }
  if (sim.comfortTier === 'thriving' || sim.comfortTier === 'comfortable') {
    return `You can sign your own lease, say yes to Friday plans, and everything after ${clock} is yours.`;
  }
  return `You'll make rent — barely — while working until ${clock} every morning just to pay back school.`;
}

function getFridayStory(weekly: number, flightDays: number | null, lang: Lang): string {
  const flightPart =
    flightDays === null
      ? lang === 'en'
        ? " A $420 flight home means putting it on a card."
        : ' 回家过节的 $420 机票只能先刷信用卡。'
      : lang === 'en'
        ? ` A $420 flight home takes ${flightDays} days of free cash.`
        : ` 一张 $420 回家机票要攒 ${flightDays} 天自由钱。`;

  if (weekly < 0) {
    return (
      (lang === 'en'
        ? `Short ${formatMoney(Math.abs(weekly))}/wk before you even buy dinner.`
        : `还没吃晚饭，这周就已经缺 ${formatMoney(Math.abs(weekly))}。`) + flightPart
    );
  }
  if (weekly < 85) {
    return (
      (lang === 'en'
        ? `One dinner out and two iced coffees wipes the week — skip the Uber home.`
        : `跟朋友吃一顿晚饭加两杯咖啡就见底了，回家得走着坐地铁。`) + flightPart
    );
  }
  if (weekly < 190) {
    return (
      (lang === 'en'
        ? `Say yes to Friday dinner and weekend coffee — just watch out for big surprises.`
        : `周五聚餐和周末咖啡都敢答应，但大额意外开销得小心。`) + flightPart
    );
  }
  return (
    (lang === 'en'
      ? `Dinner out, concerts, and still ${formatMoney(weekly - 100)}+/wk stacking into real savings.`
      : `聚餐、看演出都没问题，每周还能存下 ${formatMoney(weekly - 100)}+。`) + flightPart
  );
}

export function PaydayRealityTab({
  lang,
  plan,
  sim,
  baselineSim,
  input,
  submitting,
  city,
  lifestyle,
  isPinned,
  onCityChange,
  onLifestyleChange,
  onToggleActionMove,
  onToggleCommuteHome,
  onPinScenario,
  onOpenCompare,
}: PaydayRealityTabProps) {
  const t = UI_TEXT[lang];
  const [hoveredSeg, setHoveredSeg] = useState<string | null>(null);
  const reclaimed = computeReclaimedDelta(sim, baselineSim);

  const animWeekly = useAnimatedNumber(sim.weeklyFreeCash, 280);
  const animMonthly = useAnimatedNumber(sim.surplusMonthly, 280);
  const animTakeHome = useAnimatedNumber(sim.netTakeHomeMonthly, 260);
  const animLoan = useAnimatedNumber(sim.selectedRepayment.monthlyPayment, 260);
  const animLiving = useAnimatedNumber(sim.livingCostsMonthly, 260);

  const tierInfo = TIER_COPY[sim.comfortTier][lang];
  const positive = sim.weeklyFreeCash >= 0;
  const loanClockPct = Math.min(100, (sim.workForLoanMinutes / 480) * 100);
  const markerLeftPct = Math.max(12, Math.min(88, loanClockPct));
  const workHrs = Math.floor(sim.workForLoanMinutes / 60);
  const workMins = sim.workForLoanMinutes % 60;
  const isCommuting = input.housing === 'off_campus_with_family';

  const grossBase = Math.max(1, sim.grossMonthly);
  const segs = [
    { key: 'tax', label: lang === 'en' ? 'Taxes' : '税费', val: sim.taxesMonthly, color: '#64748b' },
    {
      key: 'ded',
      label: lang === 'en' ? '401(k)/Ins.' : '养老/医保',
      val: sim.retirement401kMonthly + sim.healthInsuranceMonthly,
      color: '#8f6aa8',
    },
    {
      key: 'loan',
      label: t.loanPay,
      val: sim.selectedRepayment.monthlyPayment,
      color: '#275882',
    },
    {
      key: 'rent',
      label: lang === 'en' ? 'Rent+Util' : '房租水电',
      val: sim.housingMonthly,
      color: '#d96b43',
    },
    {
      key: 'life',
      label: lang === 'en' ? 'Food+Commute' : '饮食通勤',
      val: sim.foodMonthly + sim.transitMonthly + sim.baseLivingMonthly,
      color: '#d49a2a',
    },
    {
      key: 'save',
      label: lang === 'en' ? 'Free cash' : '自由结余',
      val: Math.max(0, sim.surplusMonthly),
      color: '#1c7c59',
    },
  ];
  const activeSegObj = segs.find((s) => s.key === hoveredSeg) ?? null;

  return (
    <div className="tab-stack">
      {/* 1. Age-22 Verdict Hero */}
      <section className={`card hero-card mood-${sim.comfortTier}`} aria-label={tierInfo.label}>
        <div className="hero-top">
          <div className="hero-meta-row">
            <span className={`tier-chip tier-${sim.comfortTier}`}>{tierInfo.label}</span>
            <label htmlFor="hero-city" className="visually-hidden">
              {t.cityLabel}
            </label>
            <select
              id="hero-city"
              className="inline-city-select"
              value={city.id}
              onChange={(e) => onCityChange(e.target.value)}
            >
              {CITIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {t.cityLabel}: {c.name}, {c.state}
                </option>
              ))}
            </select>
            <span className="hero-school-meta">
              {plan.context.college_name} · {plan.person.major}
            </span>
          </div>

          <button
            type="button"
            className={`btn-secondary${isPinned ? ' solid' : ''}`}
            style={{ minBlockSize: 34, padding: '0 12px', fontSize: '0.8rem' }}
            onClick={onPinScenario}
          >
            {isPinned ? <Check size={14} aria-hidden="true" /> : <Bookmark size={14} aria-hidden="true" />}
            <span>{isPinned ? t.pinnedBtn : t.pinBtn}</span>
          </button>
        </div>

        <div className="verdict-block">
          <h2 className="verdict-headline">{getHeroVerdict(sim, lang)}</h2>
          <p className="verdict-sub tabular">
            {lang === 'en' ? (
              <>
                Starting pay <strong>{formatMoney(sim.grossAnnual)}/yr</strong> · Total borrowed{' '}
                <strong>{formatMoney(sim.selectedRepayment.totalBorrowed)}</strong> ·{' '}
                <strong className={positive ? 'pos-text' : 'neg-text'}>
                  {formatMoney(animWeekly, true)}/wk
                </strong>{' '}
                {t.weeklyFreeLabel}
              </>
            ) : (
              <>
                起薪 <strong>{formatMoney(sim.grossAnnual)}/年</strong> · 4 年总借款{' '}
                <strong>{formatMoney(sim.selectedRepayment.totalBorrowed)}</strong> ·{' '}
                <strong className={positive ? 'pos-text' : 'neg-text'}>
                  {formatMoney(animWeekly, true)}/周
                </strong>{' '}
                可支配
              </>
            )}
          </p>
        </div>

        <div className="reality-section-label">{t.verdictFourTitle}</div>
        <div className="reality-grid">
          {/* Q1: Move out */}
          <article className="reality-card">
            <div className="insight-head">
              <Home size={14} aria-hidden="true" />
              <span>{t.qMoveOut}</span>
            </div>
            <p
              className={`reality-status ${
                sim.landlordCheck.exempt || sim.landlordCheck.passed ? 'pass' : 'fail'
              }`}
            >
              {sim.landlordCheck.exempt
                ? t.qMoveOutExempt
                : sim.landlordCheck.passed
                  ? t.qMoveOutPass
                  : t.qMoveOutFail}
            </p>
            <p className="insight-copy tabular">
              {sim.landlordCheck.exempt
                ? lang === 'en'
                  ? 'No broker fee or security deposit while you build a cushion.'
                  : '暂时省下押金与中介费，先攒自己的起步钱。'
                : lang === 'en'
                  ? `Landlord ${sim.landlordCheck.ruleName} rule needs ${formatMoney(
                      sim.landlordCheck.requiredAnnual
                    )}/yr gross${
                      sim.landlordCheck.passed
                        ? ' — you clear it.'
                        : ` (${formatMoney(sim.landlordCheck.gapAnnual)} short).`
                    } ${t.moveInLabel}: ${formatMoney(sim.landlordCheck.moveInCashNeeded)}${
                      sim.milestones.moveInMonths === null
                        ? ''
                        : ` (~${sim.milestones.moveInMonths} ${t.monthsUnit})`
                    }.`
                  : `按房东 ${sim.landlordCheck.ruleName} 规则需税前 ${formatMoney(
                      sim.landlordCheck.requiredAnnual
                    )}/年${
                      sim.landlordCheck.passed
                        ? '（已过线）。'
                        : `（还差 ${formatMoney(sim.landlordCheck.gapAnnual)}）。`
                    }${t.moveInLabel}：${formatMoney(sim.landlordCheck.moveInCashNeeded)}${
                      sim.milestones.moveInMonths === null
                        ? ''
                        : `（约需攒 ${sim.milestones.moveInMonths} ${t.monthsUnit}）`
                    }。`}
            </p>
          </article>

          {/* Q2: Work-for-loan clock */}
          <article className="reality-card">
            <div className="insight-head">
              <Clock size={14} aria-hidden="true" />
              <span>{t.qClock}</span>
            </div>
            <p className="reality-big tabular">{sim.ownPaycheckTime}</p>
            <div className="clock-meter">
              <span className="clock-marker tabular" style={{ left: `${markerLeftPct}%` }}>
                {sim.ownPaycheckTime}
              </span>
              <div className="clock-track" aria-hidden="true">
                <div className="clock-fill" style={{ width: `${loanClockPct}%` }} />
              </div>
              <div className="clock-labels tabular">
                <span>9:00 AM</span>
                <span>{lang === 'en' ? 'Loans vs you' : '学贷 / 自己'}</span>
                <span>5:00 PM</span>
              </div>
            </div>
            <p className="insight-copy">
              {lang === 'en'
                ? `First ${workHrs}h ${workMins}m every workday go straight to debt.`
                : `每天前 ${workHrs} 小时 ${workMins} 分钟白替学贷打工。`}
            </p>
          </article>

          {/* Q3: Friday Night */}
          <article className="reality-card">
            <div className="insight-head">
              <UtensilsCrossed size={14} aria-hidden="true" />
              <span>{t.qFriday}</span>
            </div>
            <p className={`reality-big tabular ${positive ? 'pass' : 'fail'}`}>
              {formatMoney(animWeekly, true)}
              <span className="reality-unit">{lang === 'en' ? '/wk' : '/周'}</span>
            </p>
            <p className="insight-copy">
              {getFridayStory(sim.weeklyFreeCash, sim.milestones.flightDays, lang)}
            </p>
          </article>

          {/* Q4: Walk-Away Power */}
          <article className="reality-card">
            <div className="insight-head">
              <Briefcase size={14} aria-hidden="true" />
              <span>{t.qQuit}</span>
            </div>
            <p
              className={`reality-status ${
                sim.walkAwayStatus === 'free'
                  ? 'pass'
                  : sim.walkAwayStatus === 'tight'
                    ? 'warn'
                    : 'fail'
              }`}
            >
              {sim.walkAwayStatus === 'free'
                ? t.qQuitFree
                : sim.walkAwayStatus === 'tight'
                  ? t.qQuitTight
                  : t.qQuitTrapped}
            </p>
            <p className="insight-copy tabular">
              {sim.milestones.safetyNetMonths === null
                ? lang === 'en'
                  ? `A 3-month quit fund (${formatMoney(sim.milestones.safetyNetTarget)}) is unreachable while monthly cash is negative.`
                  : `只要每月还是赤字，就永远攒不出 3 个月辞职缓冲（${formatMoney(sim.milestones.safetyNetTarget)}）。`
                : lang === 'en'
                  ? `It takes ${sim.milestones.safetyNetMonths} months to build a 3-month quit fund (${formatMoney(
                      sim.milestones.safetyNetTarget
                    )}) so you don't feel stuck.`
                  : `需要 ${sim.milestones.safetyNetMonths} 个月攒够 3 个月辞职缓冲（${formatMoney(
                      sim.milestones.safetyNetTarget
                    )}），才敢离开消耗你的工作。`}
            </p>
          </article>
        </div>

        {/* Collapsible Paycheck Math Drawer */}
        <details className="math-drawer">
          <summary className="math-drawer-summary">
            <span className="tabular">
              {t.mathDrawerLabelPrefix} {formatMoney(sim.grossAnnual)}{' '}
              {t.mathDrawerLabelSuffix}
            </span>
            <ChevronDown size={16} className="drawer-chevron" aria-hidden="true" />
          </summary>

          <div className="math-drawer-body">
            <div className="hero-equation tabular">
              <span>
                {t.takeHome} <strong>{formatMoney(animTakeHome)}</strong>
              </span>
              <span className="eq-op">−</span>
              <span>
                {t.loanPay} <strong>{formatMoney(animLoan)}</strong>
              </span>
              <span className="eq-op">−</span>
              <span>
                {t.livingPay} <strong>{formatMoney(animLiving)}</strong>
              </span>
              <span className="eq-op">=</span>
              <strong style={{ color: positive ? 'var(--emerald)' : 'var(--coral)' }}>
                {formatMoney(animMonthly, true)}/mo
              </strong>
            </div>

            <div>
              <div className="bar-header-row">
                <span>{t.paycheckBreakdown}</span>
                {activeSegObj ? (
                  <span className="bar-callout-pill tabular">
                    {activeSegObj.label} · {formatMoney(activeSegObj.val)}/mo ·{' '}
                    {Math.round((activeSegObj.val / grossBase) * 100)}%
                  </span>
                ) : (
                  <span className="tabular">
                    {formatMoney(sim.grossMonthly)}/mo {lang === 'en' ? 'gross' : '税前'}
                  </span>
                )}
              </div>

              <div
                className="stacked-bar"
                role="img"
                aria-label={t.paycheckBreakdown}
                onMouseLeave={() => setHoveredSeg(null)}
              >
                {segs.map((s) => {
                  const isFocused = hoveredSeg === s.key;
                  const isDimmed = hoveredSeg !== null && !isFocused;
                  return (
                    <button
                      key={s.key}
                      type="button"
                      aria-label={`${s.label}: ${formatMoney(s.val)}`}
                      className={`bar-seg${isFocused ? ' focused' : ''}${isDimmed ? ' dimmed' : ''}`}
                      style={{
                        width: `${Math.max(0, (s.val / grossBase) * 100)}%`,
                        background: s.color,
                      }}
                      onMouseEnter={() => setHoveredSeg(s.key)}
                      onFocus={() => setHoveredSeg(s.key)}
                      onBlur={() => setHoveredSeg(null)}
                    />
                  );
                })}
              </div>

              <div className="bar-legend tabular" onMouseLeave={() => setHoveredSeg(null)}>
                {segs.map((s) => {
                  const isFocused = hoveredSeg === s.key;
                  const isDimmed = hoveredSeg !== null && !isFocused;
                  return (
                    <button
                      key={s.key}
                      type="button"
                      className={`legend-item${isFocused ? ' focused' : ''}${isDimmed ? ' dimmed' : ''}`}
                      onMouseEnter={() => setHoveredSeg(s.key)}
                      onFocus={() => setHoveredSeg(s.key)}
                      onBlur={() => setHoveredSeg(null)}
                    >
                      <span
                        className="legend-dot"
                        style={{ background: s.color }}
                        aria-hidden="true"
                      />
                      <span>
                        {s.label} <strong>{formatMoney(s.val)}</strong>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </details>
      </section>

      {/* 2. You're Still 18 — 4 Flip Switches */}
      <section className="card buyback-card" aria-label={t.buyBackTitle}>
        <div>
          <h2
            className="section-heading"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}
          >
            <Sunrise size={18} color="#1c7c59" aria-hidden="true" />
            <span>{t.buyBackTitle}</span>
          </h2>
          <p className="section-sub">{t.buyBackSub}</p>
        </div>

        <div className="buyback-pills four">
          <button
            type="button"
            className={`move-pill${isCommuting ? ' active' : ''}`}
            aria-pressed={isCommuting}
            disabled={submitting}
            onClick={onToggleCommuteHome}
          >
            <span>
              <span className="move-pill-title">{t.moveCommute}</span>
              <span className="move-pill-sub">{t.moveCommuteSub}</span>
            </span>
            <span className="move-check" aria-hidden="true">
              {isCommuting && <Check size={13} />}
            </span>
          </button>

          {([
            {
              field: 'workContribution' as const,
              title: t.moveJob,
              amt: 3500,
              active: input.workContribution > 0,
              sub:
                input.workContribution > 0
                  ? `+${formatMoney(input.workContribution)}/yr`
                  : '+$3,500/yr',
            },
            {
              field: 'externalScholarship' as const,
              title: t.moveScholarship,
              amt: 3000,
              active: input.externalScholarship > 0,
              sub:
                input.externalScholarship > 0
                  ? `+${formatMoney(input.externalScholarship)}/yr`
                  : '+$3,000/yr',
            },
            {
              field: 'parentContribution' as const,
              title: t.moveFamily,
              amt: 2000,
              active: input.parentContribution > 0,
              sub:
                input.parentContribution > 0
                  ? `+${formatMoney(input.parentContribution)}/yr`
                  : '+$2,000/yr',
            },
          ]).map((move) => (
            <button
              key={move.field}
              type="button"
              className={`move-pill${move.active ? ' active' : ''}`}
              aria-pressed={move.active}
              disabled={submitting}
              onClick={() => onToggleActionMove(move.field, move.amt)}
            >
              <span>
                <span className="move-pill-title">{move.title}</span>
                <span className="move-pill-sub tabular">{move.sub}</span>
              </span>
              <span className="move-check" aria-hidden="true">
                {move.active && <Check size={13} />}
              </span>
            </button>
          ))}
        </div>

        {reclaimed ? (
          <div role="status" className="reclaimed-bar tabular">
            {reclaimed.minutesReclaimed > 0 && (
              <span className="reclaimed-stat">
                <span className="reclaimed-label">{t.clockReclaimedLabel}:</span>
                <span className="reclaimed-val">
                  {reclaimed.fromClock} → {reclaimed.toClock} (−{reclaimed.minutesReclaimed}m)
                </span>
              </span>
            )}
            {reclaimed.monthsSooner > 0 && (
              <span className="reclaimed-stat">
                <span className="reclaimed-label">{t.debtFreeEarlierLabel}:</span>
                <span className="reclaimed-val">
                  {reclaimed.monthsSooner} {t.monthsUnit}
                </span>
              </span>
            )}
            {reclaimed.totalSaved > 50 && (
              <span className="reclaimed-stat">
                <span className="reclaimed-label">{t.staysYoursLabel}:</span>
                <span className="reclaimed-val">+{formatMoney(reclaimed.totalSaved)}</span>
              </span>
            )}
          </div>
        ) : (
          <p className="buyback-hint">{t.buyBackPrompt}</p>
        )}

        <button type="button" className="jump-compare-link" onClick={onOpenCompare}>
          <span>{t.buyBackJumpLink}</span>
          <ArrowRight size={14} aria-hidden="true" />
        </button>
      </section>

      {/* 3. Everyday Lifestyle Tradeoffs */}
      <section className="card" aria-label={t.lifeChoicesTitle}>
        <h2 className="section-heading">{t.lifeChoicesTitle}</h2>
        <p className="section-sub">{lang === 'en' ? city.costNote : city.costNoteZh}</p>

        <div className="choices-grid">
          <fieldset className="choice-group">
            <legend className="choice-legend">{t.housingPick}</legend>
            <div className="seg-col">
              {([
                { id: 'family', label: t.familyOpt, cost: Math.round(city.utilitiesInternet * 0.55) },
                {
                  id: 'roommates',
                  label: t.roommatesOpt,
                  cost: city.roommateRent + city.utilitiesInternet,
                },
                {
                  id: 'solo',
                  label: t.soloOpt,
                  cost: city.soloRent + Math.round(city.utilitiesInternet * 1.15),
                },
              ] as const).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`seg-btn${lifestyle.housing === opt.id ? ' active' : ''}`}
                  aria-pressed={lifestyle.housing === opt.id}
                  onClick={() => onLifestyleChange('housing', opt.id)}
                >
                  <span>{opt.label}</span>
                  <span className="tabular" style={{ color: 'var(--muted)', fontSize: '0.78rem' }}>
                    {formatMoney(opt.cost)}
                  </span>
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="choice-group">
            <legend className="choice-legend">{t.foodPick}</legend>
            <div className="seg-col">
              {([
                { id: 'cook', label: t.cookOpt, mult: 0.9 },
                { id: 'balanced', label: t.balancedOpt, mult: 1.55 },
                { id: 'dining', label: t.diningOpt, mult: 2.35 },
              ] as const).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`seg-btn${lifestyle.food === opt.id ? ' active' : ''}`}
                  aria-pressed={lifestyle.food === opt.id}
                  onClick={() => onLifestyleChange('food', opt.id)}
                >
                  <span>{opt.label}</span>
                  <span className="tabular" style={{ color: 'var(--muted)', fontSize: '0.78rem' }}>
                    {formatMoney(city.groceryBase * opt.mult)}
                  </span>
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="choice-group">
            <legend className="choice-legend">{t.transitPick}</legend>
            <div className="seg-col">
              {([
                { id: 'transit', label: t.transitOpt, cost: city.transitPass },
                { id: 'car', label: t.carOpt, cost: city.carCost },
              ] as const).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`seg-btn${lifestyle.transit === opt.id ? ' active' : ''}`}
                  aria-pressed={lifestyle.transit === opt.id}
                  onClick={() => onLifestyleChange('transit', opt.id)}
                >
                  <span>{opt.label}</span>
                  <span className="tabular" style={{ color: 'var(--muted)', fontSize: '0.78rem' }}>
                    {formatMoney(opt.cost)}
                  </span>
                </button>
              ))}
            </div>
          </fieldset>
        </div>

        <div className="deduction-row">
          <button
            type="button"
            className={`toggle-tile${lifestyle.onParentsInsurance ? ' active' : ''}`}
            aria-pressed={lifestyle.onParentsInsurance}
            onClick={() => onLifestyleChange('onParentsInsurance', !lifestyle.onParentsInsurance)}
          >
            <span>
              <span className="toggle-title">{t.parentsInsLabel}</span>
              <span className="toggle-sub">{t.parentsInsSub}</span>
            </span>
            <span className="switch-track" aria-hidden="true">
              <span className="switch-thumb" />
            </span>
          </button>

          <button
            type="button"
            className={`toggle-tile${lifestyle.contribute401k ? ' active' : ''}`}
            aria-pressed={lifestyle.contribute401k}
            onClick={() => onLifestyleChange('contribute401k', !lifestyle.contribute401k)}
          >
            <span>
              <span className="toggle-title">{t.k401Label}</span>
              <span className="toggle-sub tabular">
                {lang === 'en'
                  ? `Free ${formatMoney(sim.grossAnnual * 0.04)}/yr from your employer (don't leave it on the table)`
                  : `公司每年白送 ${formatMoney(sim.grossAnnual * 0.04)} 退休金，不领白不领`}
              </span>
            </span>
            <span className="switch-track" aria-hidden="true">
              <span className="switch-thumb" />
            </span>
          </button>
        </div>
      </section>

      {/* 4. What This Debt Costs Your Twenties */}
      <section className="card" aria-label={t.freedomHeading}>
        <div className="freedom-banner" style={{ marginBottom: 0 }}>
          <div className="freedom-top">
            <div>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  color: 'var(--emerald)',
                }}
              >
                <Sparkles size={13} aria-hidden="true" />
                <span>{t.freedomHeading}</span>
              </div>
              <p className="freedom-age tabular">
                {sim.freedomDay.isDebtFreeAtGrad
                  ? t.freedomAtGrad
                  : lang === 'en'
                    ? `Debt-free at age ${sim.freedomDay.debtFreeAge} (${sim.freedomDay.debtFreeYear})`
                    : `${sim.freedomDay.debtFreeAge} 岁彻底还清（${sim.freedomDay.debtFreeYear} 年）`}
              </p>
            </div>
            {!sim.freedomDay.isDebtFreeAtGrad && sim.freedomDay.instantMonthlyRaise > 0 && (
              <span className="freedom-raise-pill tabular">
                {lang === 'en'
                  ? `Instant +${formatMoney(sim.freedomDay.instantMonthlyRaise)}/mo raise`
                  : `那天相当于每月涨薪 +${formatMoney(sim.freedomDay.instantMonthlyRaise)}`}
              </span>
            )}
          </div>

          <p className="freedom-sub tabular">
            {sim.freedomDay.isDebtFreeAtGrad
              ? t.freedomAtGradSub
              : lang === 'en'
                ? `Every month until age ${sim.freedomDay.debtFreeAge}, that payment leaves your checking account. Once it stops, you get +${formatMoney(
                    sim.freedomDay.instantAnnualRaise
                  )}/yr back.`
                : `在 ${sim.freedomDay.debtFreeAge} 岁之前，这笔钱每个月都要准时扣走；还清那天起，每年立刻多出 +${formatMoney(
                    sim.freedomDay.instantAnnualRaise
                  )} 真正归你支配。`}
          </p>

          {!sim.freedomDay.isDebtFreeAtGrad && sim.freedomDay.instantMonthlyRaise > 0 && (
            <div className="dream-chips tabular">
              {sim.freedomDay.monthsToReliableCar && (
                <span className="dream-chip">
                  <Car size={13} aria-hidden="true" />
                  <span>
                    {lang === 'en'
                      ? `${sim.freedomDay.monthsToReliableCar} mo → $12k reliable used car`
                      : `${sim.freedomDay.monthsToReliableCar} 个月全款买 $12k 靠谱二手车`}
                  </span>
                </span>
              )}
              {sim.freedomDay.tripsPerYear > 0 && (
                <span className="dream-chip">
                  <Plane size={13} aria-hidden="true" />
                  <span>
                    {lang === 'en'
                      ? `${sim.freedomDay.tripsPerYear} Thanksgiving flights home / yr`
                      : `每年 ${sim.freedomDay.tripsPerYear} 张感恩节回家机票`}
                  </span>
                </span>
              )}
              {sim.freedomDay.monthsOfRentCovered !== null && (
                <span className="dream-chip">
                  <Home size={13} aria-hidden="true" />
                  <span>
                    {lang === 'en'
                      ? `${sim.freedomDay.monthsOfRentCovered} mo of rent freed every year`
                      : `每年等于白省出 ${sim.freedomDay.monthsOfRentCovered} 个月房租`}
                  </span>
                </span>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
