import { useState } from 'react';
import {
  Bookmark,
  Check,
  Clock,
  Home,
  UtensilsCrossed,
} from 'lucide-react';
import { CITIES, CityProfile } from '../data/cities';
import { BudgetSimulation, formatMoney, LifestyleState } from '../engine/budgetEngine';
import { useAnimatedNumber } from '../hooks/useAnimatedNumber';
import { Lang, TIER_COPY, UI_TEXT } from '../i18n/translations';
import { PlanResponse } from '../types/gradbuddy';

interface PaydayRealityTabProps {
  lang: Lang;
  plan: PlanResponse;
  sim: BudgetSimulation;
  city: CityProfile;
  lifestyle: LifestyleState;
  isPinned: boolean;
  onCityChange: (cityId: string) => void;
  onLifestyleChange: <K extends keyof LifestyleState>(key: K, value: LifestyleState[K]) => void;
  onPinScenario: () => void;
}

function getFridayStory(weekly: number, lang: Lang): string {
  if (weekly < 0) {
    return lang === 'en'
      ? `You're ${formatMoney(Math.abs(weekly))}/wk short before Friday dinner even starts. Even skipping rideshares won't close the gap.`
      : `周五晚饭还没开始，这周就已经透支 ${formatMoney(Math.abs(weekly))}。光靠少打车也填不上这个坑。`;
  }
  if (weekly < 85) {
    return lang === 'en'
      ? `One $48 dinner with coworkers plus two $7 iced coffees eats almost everything left this week — skip the Uber home.`
      : `跟同事吃一顿 $48 晚饭，加两杯 $7 冰美式，这周预算就见底了，回家得走去坐地铁。`;
  }
  if (weekly < 190) {
    return lang === 'en'
      ? `Enough for Friday dinner ($48), weekend coffee ($14), and one guilt-free Uber — then save the rest for rent shocks.`
      : `够吃顿 $48 周五聚餐、买周末咖啡，再打一次车——剩下的得留给下回突发账单。`;
  }
  return lang === 'en'
    ? `Easily covers dinner out, weekend hobbies, and still leaves ${formatMoney(weekly - 100)}+/wk to stack into your emergency fund.`
    : `周末聚餐、咖啡和爱好都能轻松安排，每周还能再往应急金里存 ${formatMoney(weekly - 100)}+。`;
}

export function PaydayRealityTab({
  lang,
  plan,
  sim,
  city,
  lifestyle,
  isPinned,
  onCityChange,
  onLifestyleChange,
  onPinScenario,
}: PaydayRealityTabProps) {
  const t = UI_TEXT[lang];
  const [hoveredSeg, setHoveredSeg] = useState<string | null>(null);

  const animWeekly = useAnimatedNumber(sim.weeklyFreeCash, 300);
  const animMonthly = useAnimatedNumber(sim.surplusMonthly, 300);
  const animTakeHome = useAnimatedNumber(sim.netTakeHomeMonthly, 280);
  const animLoan = useAnimatedNumber(sim.selectedRepayment.monthlyPayment, 280);
  const animLiving = useAnimatedNumber(sim.livingCostsMonthly, 280);

  const tierInfo = TIER_COPY[sim.comfortTier][lang];
  const positive = sim.weeklyFreeCash >= 0;
  const loanClockPct = Math.min(100, (sim.workForLoanMinutes / 480) * 100);
  const markerLeftPct = Math.max(12, Math.min(88, loanClockPct));
  const workHrs = Math.floor(sim.workForLoanMinutes / 60);
  const workMins = sim.workForLoanMinutes % 60;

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
      {/* Hero Reality Card */}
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
                  {c.name}, {c.state}
                </option>
              ))}
            </select>
            <span style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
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

        <div className="hero-number-band">
          <div>
            <p className="hero-kicker">{t.weeklyFreeLabel}</p>
            <p className={`hero-big tabular ${positive ? 'positive' : 'negative'}`}>
              {formatMoney(animWeekly, true)}
              <span className="hero-unit">{lang === 'en' ? '/wk' : '/周'}</span>
            </p>
            <p className="hero-headline">{tierInfo.headline}</p>
          </div>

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
                  <span className="legend-dot" style={{ background: s.color }} aria-hidden="true" />
                  <span>
                    {s.label} <strong>{formatMoney(s.val)}</strong>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3 Vivid Age-22 Life Insight Cards */}
      <section className="insights-grid" aria-label="Age 22 insights">
        <article className="insight-card">
          <div className="insight-head">
            <Clock size={14} aria-hidden="true" />
            <span>{t.clockTitle}</span>
          </div>
          <p className="insight-big tabular">{sim.ownPaycheckTime}</p>
          <div className="clock-meter">
            <span
              className="clock-marker tabular"
              style={{ left: `${markerLeftPct}%` }}
            >
              {sim.ownPaycheckTime}
            </span>
            <div className="clock-track" aria-hidden="true">
              <div className="clock-fill" style={{ width: `${loanClockPct}%` }} />
            </div>
            <div className="clock-labels tabular">
              <span>9:00 AM</span>
              <span>{lang === 'en' ? 'For loans vs you' : '学贷 / 自己'}</span>
              <span>5:00 PM</span>
            </div>
          </div>
          <p className="insight-copy">
            {lang === 'en'
              ? `Every morning, your first ${workHrs}h ${workMins}m go straight to your loan. You start earning for yourself at ${sim.ownPaycheckTime}.`
              : `每天早上 9:00 打卡，前 ${workHrs} 小时 ${workMins} 分钟都在替学贷打工，${sim.ownPaycheckTime} 才开始赚自己的钱。`}
          </p>
        </article>

        <article className="insight-card">
          <div className="insight-head">
            <UtensilsCrossed size={14} aria-hidden="true" />
            <span>{t.fridayTitle}</span>
          </div>
          <p className={`insight-big tabular ${positive ? 'pass' : 'fail'}`}>
            {formatMoney(animWeekly, true)}
            <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--muted)' }}>
              {lang === 'en' ? '/wk' : '/周'}
            </span>
          </p>
          <p className="insight-copy">{getFridayStory(sim.weeklyFreeCash, lang)}</p>
        </article>

        <article className="insight-card">
          <div className="insight-head">
            <Home size={14} aria-hidden="true" />
            <span>{t.landlordTitle}</span>
          </div>
          <p
            className={`insight-big ${
              sim.landlordCheck.exempt || sim.landlordCheck.passed ? 'pass' : 'fail'
            }`}
            style={{ fontSize: '1.22rem' }}
          >
            {sim.landlordCheck.exempt
              ? t.landlordExempt
              : sim.landlordCheck.passed
                ? t.landlordPass
                : t.landlordFail}
          </p>
          <p className="insight-copy tabular">
            {sim.landlordCheck.exempt
              ? lang === 'en'
                ? 'Skip broker fees & deposits while building your runway.'
                : '省下押金与中介费，先攒起步安全垫。'
              : lang === 'en'
                ? `${sim.landlordCheck.ruleName} rule needs ${formatMoney(sim.landlordCheck.requiredAnnual)}/yr gross${
                    sim.landlordCheck.passed
                      ? ' — you clear it.'
                      : ` (${formatMoney(sim.landlordCheck.gapAnnual)} short).`
                  } ${t.moveInLabel}: ${formatMoney(sim.landlordCheck.moveInCashNeeded)}.`
                : `按 ${sim.landlordCheck.ruleName} 规则需税前年薪 ${formatMoney(sim.landlordCheck.requiredAnnual)}${
                    sim.landlordCheck.passed
                      ? '（已达标）。'
                      : `（还差 ${formatMoney(sim.landlordCheck.gapAnnual)}）。`
                  }${t.moveInLabel}：${formatMoney(sim.landlordCheck.moveInCashNeeded)}。`}
          </p>
        </article>
      </section>

      {/* Everyday Choices + Hidden Age-22 Deductions */}
      <section className="card" aria-label={t.lifeChoicesTitle}>
        <h2 className="section-heading">{t.lifeChoicesTitle}</h2>
        <p className="section-sub">{lang === 'en' ? city.costNote : city.costNoteZh}</p>

        <div className="choices-grid">
          <fieldset className="choice-group">
            <legend className="choice-legend">{t.housingPick}</legend>
            <div className="seg-col">
              {([
                { id: 'family', label: t.familyOpt, cost: Math.round(city.utilitiesInternet * 0.55) },
                { id: 'roommates', label: t.roommatesOpt, cost: city.roommateRent + city.utilitiesInternet },
                { id: 'solo', label: t.soloOpt, cost: city.soloRent + Math.round(city.utilitiesInternet * 1.15) },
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
                  ? `Free ${formatMoney(sim.grossAnnual * 0.04)}/yr employer match`
                  : `白拿公司每年 ${formatMoney(sim.grossAnnual * 0.04)} 匹配`}
              </span>
            </span>
            <span className="switch-track" aria-hidden="true">
              <span className="switch-thumb" />
            </span>
          </button>
        </div>
      </section>

      {/* Year-1 Milestones */}
      <section className="card" aria-label={t.milestoneTitle}>
        <h3 className="section-heading" style={{ fontSize: '1.1rem' }}>
          {t.milestoneTitle}
        </h3>
        <div className="milestones-grid tabular">
          <div className="milestone-item">
            <span className="milestone-label">{t.flightLabel}</span>
            <span className="milestone-value">
              {sim.milestones.flightDays === null
                ? t.cantSave
                : `${sim.milestones.flightDays} ${t.daysUnit}`}
            </span>
            <div className="milestone-bar" aria-hidden="true">
              <div
                className="milestone-fill"
                style={{
                  width:
                    sim.milestones.flightDays === null
                      ? '0%'
                      : `${Math.min(100, (30 / Math.max(1, sim.milestones.flightDays)) * 100)}%`,
                }}
              />
            </div>
          </div>

          <div className="milestone-item">
            <span className="milestone-label">{t.moveInMilestone}</span>
            <span className="milestone-value">
              {sim.milestones.moveInMonths === 0
                ? lang === 'en'
                  ? '$0 needed'
                  : '$0 无需押金'
                : sim.milestones.moveInMonths === null
                  ? t.cantSave
                  : `${sim.milestones.moveInMonths} ${t.monthsUnit}`}
            </span>
            <div className="milestone-bar" aria-hidden="true">
              <div
                className="milestone-fill"
                style={{
                  width:
                    sim.milestones.moveInMonths === 0
                      ? '100%'
                      : sim.milestones.moveInMonths === null
                        ? '0%'
                        : `${Math.min(100, (6 / Math.max(0.5, sim.milestones.moveInMonths)) * 100)}%`,
                }}
              />
            </div>
          </div>

          <div className="milestone-item">
            <span className="milestone-label">
              {t.safetyMilestone} ({formatMoney(sim.milestones.safetyNetTarget)})
            </span>
            <span className="milestone-value">
              {sim.milestones.safetyNetMonths === null
                ? t.cantSave
                : `${sim.milestones.safetyNetMonths} ${t.monthsUnit}`}
            </span>
            <div className="milestone-bar" aria-hidden="true">
              <div
                className="milestone-fill"
                style={{
                  width:
                    sim.milestones.safetyNetMonths === null
                      ? '0%'
                      : `${Math.min(100, (12 / Math.max(1, sim.milestones.safetyNetMonths)) * 100)}%`,
                }}
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
