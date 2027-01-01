import { CityProfile } from '../data/cities';
import { PlanResponse, RepaymentMode } from '../types/gradbuddy';

export type HousingChoice = 'family' | 'roommates' | 'solo';
export type FoodChoice = 'cook' | 'balanced' | 'dining';
export type TransitChoice = 'transit' | 'car';

export interface LifestyleState {
  housing: HousingChoice;
  food: FoodChoice;
  transit: TransitChoice;
  onParentsInsurance: boolean;
  contribute401k: boolean;
}

export interface ShockEvent {
  id: string;
  month: number;
  amount: number;
  label: string;
  labelZh: string;
  description: string;
  descriptionZh: string;
}

export const SHOCK_EVENTS: ShockEvent[] = [
  {
    id: 'moving-deposit',
    month: 1,
    amount: 2200,
    label: 'Broker Fee / Moving & Bed',
    labelZh: '搬家押金与床垫置办',
    description: 'Security deposit, movers, and first Ikea run.',
    descriptionZh: '押金、搬家费和基础家居采购。',
  },
  {
    id: 'work-setup',
    month: 2,
    amount: 950,
    label: 'Work Laptop & Commute Gear',
    labelZh: '个人电脑与职场穿搭',
    description: 'Upgrading a college laptop plus office clothes.',
    descriptionZh: '替换旧电脑和入职通勤衣服。',
  },
  {
    id: 'car-repair',
    month: 4,
    amount: 1100,
    label: 'Car Repair / Emergency Trip',
    labelZh: '突发修车 / 急事返乡',
    description: 'New tires, brakes, or last-minute flight home.',
    descriptionZh: '换胎保养或临时高价机票。',
  },
  {
    id: 'urgent-care',
    month: 9,
    amount: 750,
    label: 'Dental / Urgent Care Bill',
    labelZh: '看牙 / 急诊自付账单',
    description: 'Out-of-pocket hit before insurance deductible.',
    descriptionZh: '医保免赔额以内的自付费用。',
  },
];

export type ComfortTier =
  | 'thriving'
  | 'comfortable'
  | 'tight'
  | 'paycheck'
  | 'red';

export interface RepaymentOptionMetrics {
  mode: RepaymentMode;
  available: boolean;
  monthlyPayment: number;
  totalCost: number;
  totalBorrowed: number;
  totalInterest: number;
  payoffMonths: number;
  debtFreeYear: number;
  interestSavedVsMinimum: number;
}

export interface TimelinePoint {
  month: number;
  balance: number;
  netCashFlow: number;
  loanPaymentThisMonth: number;
  inGracePeriod: boolean;
  shockAmount: number;
  shockLabels: string[];
}

export interface LandlordCheck {
  exempt: boolean;
  ruleName: '40x Annual' | '3x Monthly';
  passed: boolean;
  rentOnly: number;
  requiredAnnual: number;
  gapAnnual: number;
  moveInCashNeeded: number;
}

export interface LifeMilestones {
  flightCost: number;
  flightDays: number | null;
  moveInMonths: number | null;
  safetyNetTarget: number;
  safetyNetMonths: number | null;
}

export type WalkAwayStatus = 'free' | 'tight' | 'trapped';

export interface FreedomDayMetrics {
  debtFreeAge: number;
  debtFreeYear: number;
  isDebtFreeAtGrad: boolean;
  instantMonthlyRaise: number;
  instantAnnualRaise: number;
  monthsToPaidOffCar: number | null;
  monthsToReliableCar: number | null;
  yearsToDownPayment: number | null;
  monthsOfRentCovered: number | null;
  tripsPerYear: number;
}

export interface ReclaimedDelta {
  minutesReclaimed: number;
  fromClock: string;
  toClock: string;
  monthsSooner: number;
  totalSaved: number;
  weeklyCashGained: number;
}

export interface BudgetSimulation {
  grossAnnual: number;
  grossMonthly: number;
  retirement401kMonthly: number;
  employerMatchAnnual: number;
  healthInsuranceMonthly: number;
  federalTaxMonthly: number;
  ficaTaxMonthly: number;
  stateTaxMonthly: number;
  taxesMonthly: number;
  effectiveTaxRate: number;
  netTakeHomeMonthly: number;

  selectedRepayment: RepaymentOptionMetrics;
  repaymentOptions: Record<RepaymentMode, RepaymentOptionMetrics>;

  federalLoanShare: number;
  graceLoanMonthly: number;
  gracePeriodMonthlySurplus: number;
  postGraceMonthlySurplus: number;
  month7Drop: number;

  rentOnlyMonthly: number;
  utilitiesMonthly: number;
  housingMonthly: number;
  foodMonthly: number;
  transitMonthly: number;
  baseLivingMonthly: number;
  livingCostsMonthly: number;

  surplusMonthly: number;
  weeklyFreeCash: number;
  savingsRate: number;
  loanToTakeHomePct: number;
  rentToTakeHomePct: number;
  emergencyFundMonths: number;
  comfortTier: ComfortTier;

  workForLoanMinutes: number;
  ownPaycheckTime: string;
  landlordCheck: LandlordCheck;
  milestones: LifeMilestones;
  freedomDay: FreedomDayMetrics;
  walkAwayStatus: WalkAwayStatus;

  timeline: TimelinePoint[];
  endingBalance12Mo: number;
  lowestBalance12Mo: number;
  totalShocks: number;
}

const FOOD_MULTIPLIER: Record<FoodChoice, number> = {
  cook: 0.9,
  balanced: 1.55,
  dining: 2.35,
};

const BASE_GRAD_YEAR = 2031;
const HEALTH_INSURANCE_COST = 185;
const FLIGHT_HOME_COST = 420;
const BASE_ESSENTIALS_BUFFER = 210; // phone, toiletries, modest weekend baseline

function estimateFederalAnnualTax(grossAnnual: number): number {
  const stdDeduction = 15000;
  const taxable = Math.max(0, grossAnnual - stdDeduction);
  const brackets: Array<[number, number]> = [
    [11925, 0.1],
    [48475, 0.12],
    [103350, 0.22],
    [197300, 0.24],
    [250500, 0.32],
    [626350, 0.35],
    [Infinity, 0.37],
  ];
  let tax = 0;
  let prev = 0;
  for (const [cap, rate] of brackets) {
    if (taxable <= prev) break;
    const chunk = Math.min(taxable, cap) - prev;
    tax += chunk * rate;
    prev = cap;
  }
  return tax;
}

function getRepaymentMonths(payments: number[] | undefined, fallbackMonths: number): number {
  if (!payments || payments.length === 0) return fallbackMonths;
  let lastPositive = 0;
  for (let i = 0; i < payments.length; i++) {
    if (payments[i] > 0.5) lastPositive = i + 1;
  }
  return lastPositive || fallbackMonths;
}

function formatWorkClock(minutesAfterNine: number): string {
  const clamped = Math.max(0, Math.min(480, Math.round(minutesAfterNine)));
  const totalMinutes = 9 * 60 + clamped;
  const hrs24 = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  const suffix = hrs24 >= 12 ? 'PM' : 'AM';
  const hrs12 = hrs24 > 12 ? hrs24 - 12 : hrs24;
  return `${hrs12}:${String(mins).padStart(2, '0')} ${suffix}`;
}

function estimateFederalLoanShare(plan: PlanResponse): number {
  const loans = plan.headline?.breakdown?.loans;
  if (!loans || loans.length === 0) return 0.6;
  const total = loans.reduce((s, l) => s + Math.max(0, l.borrowed || 0), 0);
  if (total <= 0) return 0.6;
  const fed = loans
    .filter((l) => /federal/i.test(l.name) || /direct/i.test(l.key))
    .reduce((s, l) => s + Math.max(0, l.borrowed || 0), 0);
  return Math.max(0, Math.min(1, fed / total));
}

function buildRepaymentOptions(plan: PlanResponse): Record<RepaymentMode, RepaymentOptionMetrics> {
  const minTotal = plan.minimum?.total_cost ?? 0;
  const borrowedFallback =
    plan.headline?.total_borrowed ??
    plan.result?.total_borrowed ??
    plan.minimum?.total_borrowed ??
    0;

  const recAvailable = plan.outcome.kind === 'plan' && Boolean(plan.result || plan.headline);
  const recMonthly =
    plan.result?.total_monthly_payments?.[0] ?? plan.headline?.monthly_payment ?? 0;
  const recTotal = plan.result?.total_cost ?? plan.headline?.breakdown?.repaid ?? 0;
  const recMonths =
    plan.headline?.repayment_months ??
    getRepaymentMonths(plan.result?.total_monthly_payments, 120);

  const fixedAvailable = Boolean(plan.lowest_fixed_payment?.monthly_payment);
  const fixedMonthly = plan.lowest_fixed_payment?.monthly_payment ?? 0;
  const fixedTotal =
    plan.lowest_fixed_payment?.result?.total_cost ??
    (fixedAvailable ? Math.max(borrowedFallback, fixedMonthly * 180) : 0);
  const fixedMonths = getRepaymentMonths(
    plan.lowest_fixed_payment?.result?.total_monthly_payments,
    180
  );

  const minAvailable = Boolean(plan.minimum);
  const minMonthly = plan.minimum?.total_monthly_payments?.[0] ?? 0;
  const minMonths = getRepaymentMonths(plan.minimum?.total_monthly_payments, 180);
  const baselineMinTotal = minAvailable ? minTotal : Math.max(recTotal, fixedTotal);

  const make = (
    mode: RepaymentMode,
    available: boolean,
    monthlyPayment: number,
    totalCost: number,
    totalBorrowed: number,
    payoffMonths: number
  ): RepaymentOptionMetrics => ({
    mode,
    available,
    monthlyPayment,
    totalCost,
    totalBorrowed,
    totalInterest: Math.max(0, totalCost - totalBorrowed),
    payoffMonths,
    debtFreeYear: BASE_GRAD_YEAR + Math.ceil(payoffMonths / 12),
    interestSavedVsMinimum:
      available && baselineMinTotal > 0 ? Math.max(0, baselineMinTotal - totalCost) : 0,
  });

  return {
    recommended: make(
      'recommended',
      recAvailable,
      recMonthly,
      recTotal,
      plan.result?.total_borrowed ?? borrowedFallback,
      recMonths
    ),
    lowest_fixed: make(
      'lowest_fixed',
      fixedAvailable,
      fixedMonthly,
      fixedTotal,
      plan.lowest_fixed_payment?.result?.total_borrowed ?? borrowedFallback,
      fixedMonths
    ),
    minimum: make(
      'minimum',
      minAvailable,
      minMonthly,
      minTotal,
      plan.minimum?.total_borrowed ?? borrowedFallback,
      minMonths
    ),
  };
}

export function simulateFirstYearBudget(
  plan: PlanResponse,
  city: CityProfile,
  lifestyle: LifestyleState,
  repaymentMode: RepaymentMode,
  activeShockIds: string[],
  useGracePeriod = true
): BudgetSimulation {
  const grossAnnual = Math.max(0, plan.person?.starting_income ?? 0);
  const grossMonthly = grossAnnual / 12;

  const retirement401kAnnual = lifestyle.contribute401k ? grossAnnual * 0.04 : 0;
  const retirement401kMonthly = retirement401kAnnual / 12;
  const employerMatchAnnual = lifestyle.contribute401k ? grossAnnual * 0.04 : 0;
  const healthInsuranceMonthly = lifestyle.onParentsInsurance ? 0 : HEALTH_INSURANCE_COST;

  const preTaxDeductionAnnual = retirement401kAnnual + healthInsuranceMonthly * 12;
  const taxableBaseAnnual = Math.max(0, grossAnnual - preTaxDeductionAnnual);

  const federalTaxMonthly = estimateFederalAnnualTax(taxableBaseAnnual) / 12;
  const ficaTaxMonthly = (grossAnnual * 0.0765) / 12;
  const stateTaxMonthly = (taxableBaseAnnual * city.stateTaxRate) / 12;
  const taxesMonthly = federalTaxMonthly + ficaTaxMonthly + stateTaxMonthly;
  const effectiveTaxRate = grossAnnual > 0 ? (taxesMonthly * 12) / grossAnnual : 0;
  const netTakeHomeMonthly = Math.max(
    0,
    grossMonthly - taxesMonthly - retirement401kMonthly - healthInsuranceMonthly
  );

  const repaymentOptions = buildRepaymentOptions(plan);
  let selectedRepayment = repaymentOptions[repaymentMode];
  if (!selectedRepayment.available) {
    selectedRepayment = repaymentOptions.lowest_fixed.available
      ? repaymentOptions.lowest_fixed
      : repaymentOptions.minimum;
  }

  const rentOnlyMonthly =
    lifestyle.housing === 'family'
      ? 0
      : lifestyle.housing === 'roommates'
        ? city.roommateRent
        : city.soloRent;

  const utilitiesMonthly =
    lifestyle.housing === 'family'
      ? Math.round(city.utilitiesInternet * 0.55)
      : lifestyle.housing === 'roommates'
        ? city.utilitiesInternet
        : Math.round(city.utilitiesInternet * 1.15);

  const housingMonthly = rentOnlyMonthly + utilitiesMonthly;
  const foodMonthly = Math.round(city.groceryBase * FOOD_MULTIPLIER[lifestyle.food]);
  const transitMonthly = lifestyle.transit === 'transit' ? city.transitPass : city.carCost;
  const baseLivingMonthly = BASE_ESSENTIALS_BUFFER;
  const livingCostsMonthly = housingMonthly + foodMonthly + transitMonthly + baseLivingMonthly;

  const surplusMonthly = netTakeHomeMonthly - selectedRepayment.monthlyPayment - livingCostsMonthly;
  const weeklyFreeCash = surplusMonthly / 4.333;
  const savingsRate = netTakeHomeMonthly > 0 ? surplusMonthly / netTakeHomeMonthly : 0;
  const loanToTakeHomePct =
    netTakeHomeMonthly > 0 ? (selectedRepayment.monthlyPayment / netTakeHomeMonthly) * 100 : 0;
  const rentToTakeHomePct =
    netTakeHomeMonthly > 0 ? (housingMonthly / netTakeHomeMonthly) * 100 : 0;

  // Clock-In Truth (9:00 AM - 5:00 PM = 480 min workday)
  const workForLoanMinutes =
    netTakeHomeMonthly > 0
      ? Math.min(480, Math.round((selectedRepayment.monthlyPayment / netTakeHomeMonthly) * 480))
      : 0;
  const ownPaycheckTime = formatWorkClock(workForLoanMinutes);

  // Real landlord screening rule
  const isNyc = city.id === 'new-york';
  const ruleName: '40x Annual' | '3x Monthly' = isNyc ? '40x Annual' : '3x Monthly';
  const requiredAnnual = isNyc ? rentOnlyMonthly * 40 : rentOnlyMonthly * 3 * 12;
  const moveInCashNeeded =
    lifestyle.housing === 'family' ? 0 : rentOnlyMonthly * 2 + 450;
  const landlordCheck: LandlordCheck = {
    exempt: lifestyle.housing === 'family',
    ruleName,
    passed: lifestyle.housing === 'family' || grossAnnual >= requiredAnnual,
    rentOnly: rentOnlyMonthly,
    requiredAnnual,
    gapAnnual: Math.max(0, requiredAnnual - grossAnnual),
    moveInCashNeeded,
  };

  // Tangible Year-1 milestones
  const essentialMonthly = housingMonthly + foodMonthly + transitMonthly + selectedRepayment.monthlyPayment;
  const safetyNetTarget = Math.round(essentialMonthly * 3);
  const dailyFreeCash = surplusMonthly / 30;
  const milestones: LifeMilestones = {
    flightCost: FLIGHT_HOME_COST,
    flightDays: dailyFreeCash > 0 ? Math.ceil(FLIGHT_HOME_COST / dailyFreeCash) : null,
    moveInMonths:
      lifestyle.housing === 'family'
        ? 0
        : surplusMonthly > 0
          ? Number((moveInCashNeeded / surplusMonthly).toFixed(1))
          : null,
    safetyNetTarget,
    safetyNetMonths:
      surplusMonthly > 0 ? Number((safetyNetTarget / surplusMonthly).toFixed(1)) : null,
  };

  // 6-Month Federal Grace Period Illusion -> Month-7 Cliff
  const federalLoanShare = estimateFederalLoanShare(plan);
  const graceLoanMonthly = selectedRepayment.monthlyPayment * (1 - federalLoanShare);
  const gracePeriodMonthlySurplus = netTakeHomeMonthly - graceLoanMonthly - livingCostsMonthly;
  const postGraceMonthlySurplus = surplusMonthly;
  const month7Drop = Math.max(0, gracePeriodMonthlySurplus - postGraceMonthlySurplus);

  const startingSavings = 1500;
  const timeline: TimelinePoint[] = [];
  let balance = startingSavings;
  let totalShocks = 0;
  let lowestBalance12Mo = balance;

  for (let m = 1; m <= 12; m++) {
    const inGracePeriod = useGracePeriod && m <= 6;
    const loanPaymentThisMonth = inGracePeriod
      ? graceLoanMonthly
      : selectedRepayment.monthlyPayment;
    const shocksThisMonth = SHOCK_EVENTS.filter(
      (ev) => ev.month === m && activeShockIds.includes(ev.id)
    );
    const shockAmount = shocksThisMonth.reduce((sum, ev) => sum + ev.amount, 0);
    totalShocks += shockAmount;

    const netCashFlow = netTakeHomeMonthly - loanPaymentThisMonth - livingCostsMonthly - shockAmount;
    balance += netCashFlow;
    if (balance < lowestBalance12Mo) lowestBalance12Mo = balance;

    timeline.push({
      month: m,
      balance: Math.round(balance),
      netCashFlow: Math.round(netCashFlow),
      loanPaymentThisMonth: Math.round(loanPaymentThisMonth),
      inGracePeriod,
      shockAmount,
      shockLabels: shocksThisMonth.map((s) => s.label),
    });
  }

  const endingBalance12Mo = Math.round(balance);
  const emergencyFundMonths =
    essentialMonthly > 0 ? Math.max(0, endingBalance12Mo / essentialMonthly) : 0;

  let comfortTier: ComfortTier;
  if (surplusMonthly < 0) comfortTier = 'red';
  else if (surplusMonthly < 250) comfortTier = 'paycheck';
  else if (surplusMonthly < 650) comfortTier = 'tight';
  else if (surplusMonthly < 1300) comfortTier = 'comfortable';
  else comfortTier = 'thriving';

  const walkAwayStatus: WalkAwayStatus =
    surplusMonthly <= 0 || milestones.safetyNetMonths === null || milestones.safetyNetMonths > 18
      ? 'trapped'
      : milestones.safetyNetMonths > 8
        ? 'tight'
        : 'free';

  const isDebtFreeAtGrad = selectedRepayment.totalBorrowed < 1;
  const freedomDay: FreedomDayMetrics = {
    debtFreeAge: isDebtFreeAtGrad ? 22 : 22 + Math.ceil(selectedRepayment.payoffMonths / 12),
    debtFreeYear: isDebtFreeAtGrad ? BASE_GRAD_YEAR : selectedRepayment.debtFreeYear,
    isDebtFreeAtGrad,
    instantMonthlyRaise: selectedRepayment.monthlyPayment,
    instantAnnualRaise: Math.round(selectedRepayment.monthlyPayment * 12),
    monthsToPaidOffCar:
      selectedRepayment.monthlyPayment > 0
        ? Math.ceil(18000 / selectedRepayment.monthlyPayment)
        : null,
    monthsToReliableCar:
      selectedRepayment.monthlyPayment > 0
        ? Math.ceil(12000 / selectedRepayment.monthlyPayment)
        : null,
    yearsToDownPayment:
      selectedRepayment.monthlyPayment > 0
        ? Number((40000 / (selectedRepayment.monthlyPayment * 12)).toFixed(1))
        : null,
    monthsOfRentCovered:
      selectedRepayment.monthlyPayment > 0 && housingMonthly > 0
        ? Number(((selectedRepayment.monthlyPayment * 12) / housingMonthly).toFixed(1))
        : null,
    tripsPerYear:
      selectedRepayment.monthlyPayment > 0
        ? Math.max(1, Math.floor((selectedRepayment.monthlyPayment * 12) / FLIGHT_HOME_COST))
        : 0,
  };

  return {
    grossAnnual,
    grossMonthly,
    retirement401kMonthly,
    employerMatchAnnual,
    healthInsuranceMonthly,
    federalTaxMonthly,
    ficaTaxMonthly,
    stateTaxMonthly,
    taxesMonthly,
    effectiveTaxRate,
    netTakeHomeMonthly,
    selectedRepayment,
    repaymentOptions,
    federalLoanShare,
    graceLoanMonthly,
    gracePeriodMonthlySurplus,
    postGraceMonthlySurplus,
    month7Drop,
    rentOnlyMonthly,
    utilitiesMonthly,
    housingMonthly,
    foodMonthly,
    transitMonthly,
    baseLivingMonthly,
    livingCostsMonthly,
    surplusMonthly,
    weeklyFreeCash,
    savingsRate,
    loanToTakeHomePct,
    rentToTakeHomePct,
    emergencyFundMonths,
    comfortTier,
    workForLoanMinutes,
    ownPaycheckTime,
    landlordCheck,
    milestones,
    freedomDay,
    walkAwayStatus,
    timeline,
    endingBalance12Mo,
    lowestBalance12Mo,
    totalShocks,
  };
}

export function formatMoney(amount: number, showSign = false): string {
  const abs = Math.abs(Math.round(amount));
  const formatted = abs.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });
  if (amount < -0.5) return `-${formatted}`;
  if (showSign && amount > 0.5) return `+${formatted}`;
  return formatted;
}

export function computeReclaimedDelta(
  current: BudgetSimulation,
  baseline: BudgetSimulation | null
): ReclaimedDelta | null {
  if (!baseline) return null;
  const minutesReclaimed = Math.round(baseline.workForLoanMinutes - current.workForLoanMinutes);
  const monthsSooner = Math.round(
    baseline.selectedRepayment.payoffMonths - current.selectedRepayment.payoffMonths
  );
  const totalSaved = Math.round(
    baseline.selectedRepayment.totalCost - current.selectedRepayment.totalCost
  );
  const weeklyCashGained = current.weeklyFreeCash - baseline.weeklyFreeCash;

  if (totalSaved <= 50 && minutesReclaimed <= 0 && monthsSooner <= 0 && weeklyCashGained <= 1) {
    return null;
  }

  return {
    minutesReclaimed: Math.max(0, minutesReclaimed),
    fromClock: baseline.ownPaycheckTime,
    toClock: current.ownPaycheckTime,
    monthsSooner: Math.max(0, monthsSooner),
    totalSaved: Math.max(0, totalSaved),
    weeklyCashGained,
  };
}

export function buildParentTalkMessage(
  plan: PlanResponse,
  sim: BudgetSimulation,
  comparePlan: PlanResponse | null,
  compareSim: BudgetSimulation | null,
  lang: 'en' | 'zh'
): string {
  const school = plan.context.college_name;
  const major = plan.person.major;
  const borrowed = formatMoney(sim.selectedRepayment.totalBorrowed);
  const monthlyLoan = formatMoney(sim.selectedRepayment.monthlyPayment);
  const weekly = formatMoney(sim.weeklyFreeCash, true);
  const clock = sim.ownPaycheckTime;

  const hasComparison =
    comparePlan &&
    compareSim &&
    comparePlan.context.college_id !== plan.context.college_id;

  if (lang === 'zh') {
    const landlordLine = sim.landlordCheck.exempt
      ? '毕业后如果住家里暂时不用签租约。'
      : sim.landlordCheck.passed
        ? '按房东规则，毕业第一年我应该能自己签租约。'
        : '按房东收入审核规则，毕业第一年我可能还得请你们做担保人才能租到房。';

    const compareBlock = hasComparison
      ? `\n我也把 ${comparePlan.context.college_name} 放进来对比了一下：总借贷大约是 ${formatMoney(
          compareSim.selectedRepayment.totalBorrowed
        )}，每月学贷约 ${formatMoney(
          compareSim.selectedRepayment.monthlyPayment
        )}，每周自由钱大概是 ${formatMoney(compareSim.weeklyFreeCash, true)}，比当前方案${
          compareSim.weeklyFreeCash >= sim.weeklyFreeCash ? '更松一些' : '紧一些'
        }。\n`
      : '\n';

    return `爸妈，我最近在认真看 5 月 1 日之前要做的选校决定，不想只是看名气就签学贷，所以拿真实数据模拟了一下毕业后 22 岁的生活。

如果我去 ${school} 读 ${major}：
- 4 年下来预估要背约 ${borrowed} 学贷，毕业第 7 个月起每月大概要还 ${monthlyLoan}
- 每天早上 9 点上班，要一直干到 ${clock} 才开始赚自己的钱
- 扣完房租、生活费和学贷，每周大概剩下 ${weekly}
- ${landlordLine}${compareBlock}
我不是想让你们突然掏很多钱，只是想一起把账看清楚再决定。方便的时候能聊聊这 3 个问题吗？
1. 家里每年能实际帮多少、不影响到你们自己的退休安排？
2. 这笔学贷里有多少是联邦贷款、有多少需要父母签字或共同贷款？
3. 如果我们一起看看更省钱的选项（比如州立公立或住家走读），你们觉得值不值得？`;
  }

  const landlordLineEn = sim.landlordCheck.exempt
    ? 'If I stay home after grad, I skip the lease check for now.'
    : sim.landlordCheck.passed
      ? 'On paper, I should clear the landlord income rule on my own.'
      : "Under typical landlord rules, I'd probably still need a parent guarantor to sign a lease.";

  const compareBlockEn = hasComparison
    ? `\nI also compared ${comparePlan.context.college_name}: ~${formatMoney(
        compareSim.selectedRepayment.totalBorrowed
      )} borrowed, ${formatMoney(
        compareSim.selectedRepayment.monthlyPayment
      )}/mo loan, and ${formatMoney(compareSim.weeklyFreeCash, true)}/wk left over.\n`
    : '\n';

  return `Hey Mom & Dad — I'm trying to be smart before May 1 instead of just signing whatever financial aid letter shows up. I ran my real numbers to see what life at 22 actually feels like.

For ${school} (${major}):
- Estimated borrowing over 4 years: ${borrowed} (~${monthlyLoan}/mo once grace period ends)
- Every workday from 9:00 AM, I'd work until ${clock} just to pay loans before earning for myself
- After rent, food, and loans, I'd have about ${weekly}/wk left
- ${landlordLineEn}${compareBlockEn}
I'm not asking you to magically pay more — I just want us to look at the same numbers before I commit. Could we talk through 3 quick things this week?
1. What can the family realistically help with without hurting your retirement?
2. How much of this gap would be federal loans vs. loans that need a parent cosigner?
3. If we compare a lower-debt option (like in-state public or commuting), do you think the trade-off is worth it?`;
}
