import { CityProfile } from '../data/cities';
import { PlanResponse, RepaymentMode } from '../types/gradbuddy';

export type HousingChoice = 'family' | 'roommates' | 'solo';
export type FoodChoice = 'cook' | 'balanced' | 'dining';
export type TransitChoice = 'transit' | 'car';
export type LifestyleChoice = 'minimal' | 'balanced' | 'social';

export interface LifestyleState {
  housing: HousingChoice;
  food: FoodChoice;
  transit: TransitChoice;
  lifestyle: LifestyleChoice;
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
    label: 'Security Deposit & Moving',
    labelZh: '搬家押金与置办',
    description: 'First apartment deposit, movers, and basic furniture.',
    descriptionZh: '首套租房押金、搬家费和基础家具。',
  },
  {
    id: 'work-setup',
    month: 2,
    amount: 950,
    label: 'Laptop & Work Wardrobe',
    labelZh: '电脑与职场穿搭',
    description: 'Upgrade personal gear and interview/office clothes.',
    descriptionZh: '升级个人设备及入职通勤衣物。',
  },
  {
    id: 'car-repair',
    month: 4,
    amount: 1100,
    label: 'Unexpected Car / Transit Hit',
    labelZh: '突发修车 / 通勤支出',
    description: 'Tires, brake service, or emergency travel home.',
    descriptionZh: '换胎保养或突发返乡车票支出。',
  },
  {
    id: 'urgent-care',
    month: 7,
    amount: 750,
    label: 'Urgent Care / Dental Bill',
    labelZh: '急诊 / 牙科账单',
    description: 'Out-of-pocket medical deductible before insurance.',
    descriptionZh: '医保免赔额内的自付医疗费用。',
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
  shockAmount: number;
  shockLabels: string[];
}

export interface BudgetSimulation {
  grossAnnual: number;
  grossMonthly: number;
  federalTaxMonthly: number;
  ficaTaxMonthly: number;
  stateTaxMonthly: number;
  taxesMonthly: number;
  effectiveTaxRate: number;
  netTakeHomeMonthly: number;

  selectedRepayment: RepaymentOptionMetrics;
  repaymentOptions: Record<RepaymentMode, RepaymentOptionMetrics>;

  housingMonthly: number;
  foodMonthly: number;
  transitMonthly: number;
  lifestyleMonthly: number;
  livingCostsMonthly: number;

  surplusMonthly: number;
  savingsRate: number;
  loanToTakeHomePct: number;
  rentToTakeHomePct: number;
  emergencyFundMonths: number;
  comfortTier: ComfortTier;

  timeline: TimelinePoint[];
  endingBalance12Mo: number;
  lowestBalance12Mo: number;
  totalShocks: number;
}

const FOOD_MULTIPLIER: Record<FoodChoice, number> = {
  cook: 0.92,
  balanced: 1.55,
  dining: 2.3,
};

const LIFESTYLE_SPEND: Record<LifestyleChoice, number> = {
  minimal: 190,
  balanced: 420,
  social: 760,
};

const BASE_GRAD_YEAR = 2031;

/**
 * Estimates 2025-style single-filer federal income tax using standard deduction.
 */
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
  activeShockIds: string[]
): BudgetSimulation {
  const grossAnnual = Math.max(0, plan.person?.starting_income ?? 0);
  const grossMonthly = grossAnnual / 12;

  const federalTaxMonthly = estimateFederalAnnualTax(grossAnnual) / 12;
  const ficaTaxMonthly = (grossAnnual * 0.0765) / 12;
  const stateTaxMonthly = (grossAnnual * city.stateTaxRate) / 12;
  const taxesMonthly = federalTaxMonthly + ficaTaxMonthly + stateTaxMonthly;
  const effectiveTaxRate = grossAnnual > 0 ? (taxesMonthly * 12) / grossAnnual : 0;
  const netTakeHomeMonthly = Math.max(0, grossMonthly - taxesMonthly);

  const repaymentOptions = buildRepaymentOptions(plan);
  let selectedRepayment = repaymentOptions[repaymentMode];
  if (!selectedRepayment.available) {
    selectedRepayment = repaymentOptions.lowest_fixed.available
      ? repaymentOptions.lowest_fixed
      : repaymentOptions.minimum;
  }

  const housingMonthly =
    lifestyle.housing === 'family'
      ? Math.round(city.utilitiesInternet * 0.65)
      : lifestyle.housing === 'roommates'
        ? city.roommateRent + city.utilitiesInternet
        : city.soloRent + Math.round(city.utilitiesInternet * 1.15);

  const foodMonthly = Math.round(city.groceryBase * FOOD_MULTIPLIER[lifestyle.food]);
  const transitMonthly = lifestyle.transit === 'transit' ? city.transitPass : city.carCost;
  const lifestyleMonthly = LIFESTYLE_SPEND[lifestyle.lifestyle];
  const livingCostsMonthly = housingMonthly + foodMonthly + transitMonthly + lifestyleMonthly;

  const surplusMonthly = netTakeHomeMonthly - selectedRepayment.monthlyPayment - livingCostsMonthly;
  const savingsRate = netTakeHomeMonthly > 0 ? surplusMonthly / netTakeHomeMonthly : 0;
  const loanToTakeHomePct =
    netTakeHomeMonthly > 0 ? (selectedRepayment.monthlyPayment / netTakeHomeMonthly) * 100 : 0;
  const rentToTakeHomePct =
    netTakeHomeMonthly > 0 ? (housingMonthly / netTakeHomeMonthly) * 100 : 0;

  const essentialMonthly = housingMonthly + foodMonthly + transitMonthly + selectedRepayment.monthlyPayment;
  const startingSavings = 1500;

  const timeline: TimelinePoint[] = [];
  let balance = startingSavings;
  let totalShocks = 0;
  let lowestBalance12Mo = balance;

  for (let m = 1; m <= 12; m++) {
    const shocksThisMonth = SHOCK_EVENTS.filter(
      (ev) => ev.month === m && activeShockIds.includes(ev.id)
    );
    const shockAmount = shocksThisMonth.reduce((sum, ev) => sum + ev.amount, 0);
    totalShocks += shockAmount;

    const netCashFlow = surplusMonthly - shockAmount;
    balance += netCashFlow;
    if (balance < lowestBalance12Mo) lowestBalance12Mo = balance;

    timeline.push({
      month: m,
      balance: Math.round(balance),
      netCashFlow: Math.round(netCashFlow),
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

  return {
    grossAnnual,
    grossMonthly,
    federalTaxMonthly,
    ficaTaxMonthly,
    stateTaxMonthly,
    taxesMonthly,
    effectiveTaxRate,
    netTakeHomeMonthly,
    selectedRepayment,
    repaymentOptions,
    housingMonthly,
    foodMonthly,
    transitMonthly,
    lifestyleMonthly,
    livingCostsMonthly,
    surplusMonthly,
    savingsRate,
    loanToTakeHomePct,
    rentToTakeHomePct,
    emergencyFundMonths,
    comfortTier,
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
