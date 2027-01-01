export type DegreeType = 'bachelors' | 'associates' | 'masters';

export type HousingOption =
  | 'on_campus'
  | 'off_campus_with_family'
  | 'off_campus_not_with_family';

export type RepaymentMode = 'recommended' | 'lowest_fixed' | 'minimum';

export interface CollegeSummary {
  unit_id: string;
  name: string;
  short_name: string;
  alias: string;
  city: string;
  state: string;
  sector: 'public' | 'private';
  degrees: DegreeType[];
  default_housing: HousingOption;
}

export interface SalaryBasis {
  source: string;
  data_year: number | null;
  projected_to_year: number | null;
}

export interface MajorSummary {
  cip_code: string;
  name: string;
  family: { name: string; cip_code: string } | null;
  offering?: 'reported' | 'modeled' | 'not_offered' | 'no_data';
  at_school?: boolean;
  pay?: {
    amount: number;
    basis: SalaryBasis;
  };
}

export interface MajorsResponse {
  college: CollegeSummary;
  degree_type: DegreeType;
  majors: MajorSummary[];
}

export interface ScholarshipItem {
  name: string;
  amount: number;
  is_recurring: boolean;
}

export interface CollegeYearBreakdown {
  cost: number;
  tuition: number;
  housing: number;
  other: number;
  grants: number;
  price: number;
  family: number;
  work: number;
  parents: number;
  borrowed: number;
}

export interface LoanSummaryItem {
  key: string;
  name: string;
  borrowed: number;
}

export interface PlanResultNumbers {
  total_cost: number;
  total_borrowed: number;
  total_monthly_payments?: number[];
  success: boolean;
  federal_repayment_plan?: string;
  minimum_feasible_budget?: number;
}

export interface PlanResponse {
  version?: string;
  engine?: string;
  person: {
    starting_income: number;
    parent_contribution: number;
    student_employment_contribution: number;
    tuition: number;
    room_and_board: number;
    other_expenses: number;
    scholarships: ScholarshipItem[];
    graduation_time: number;
    major: string;
    income_appreciation: number;
    tuition_increase_rate: number;
    max_dti: number;
    federal_repayment_plan: string;
    starting_income_source?: SalaryBasis;
  };
  context: {
    college_id: string;
    college_name: string;
    degree_type: DegreeType;
    cip_code: string;
    state: string;
    housing: HousingOption;
    free_tuition?: string;
    major_family?: { name: string; cip_code: string };
  };
  defaults: {
    filled: string[];
    college: {
      id: string;
      name: string;
      state: string;
      sector: 'public' | 'private';
      matched: string;
    };
    costs: {
      tuition: number;
      room_and_board: number;
      other_expenses: number;
      total: number;
      housing: HousingOption;
      growth_rate: number;
      years: number;
    };
    aid: {
      grants: number;
      free_tuition?: boolean;
      full_cost_of_attendance?: boolean;
      income_basis?: string;
      state?: string;
    };
    salary: {
      amount: number;
      major: string;
      cip_code: string;
      basis: SalaryBasis;
      offering?: string;
    };
    notes: string[];
  } | null;
  outcome: {
    kind: 'plan' | 'no-plan';
    result?: PlanResultNumbers;
  };
  result?: PlanResultNumbers | null;
  minimum?: PlanResultNumbers | null;
  lowest_fixed_payment?: {
    monthly_payment: number;
    share_of_salary: number;
    result?: PlanResultNumbers;
  } | null;
  headline?: {
    kind: string;
    total_borrowed: number;
    monthly_payment: number;
    income_share_pct: number;
    fixed_monthly: boolean;
    repayment_months: number;
    college_years: number;
    no_new_loans: boolean;
    breakdown: {
      borrowed: number;
      borrowed_by_year: number[];
      existing_debt: number;
      loans: LoanSummaryItem[];
      college_years: CollegeYearBreakdown[];
      interest_before_grad: number;
      interest_after_grad: number;
      forgiven: number;
      repaid: number;
    };
  } | null;
  explanation: {
    kind: string;
    title: string;
    lead: string;
    details: string[];
    fixes: Array<string | { label?: string; detail?: string; description?: string; text?: string }>;
  };
  link: {
    url: string;
    partner: { id: string; name: string } | null;
    note?: string;
  };
  partner_note?: string;
}

export interface StudentInput {
  collegeState: string;
  collegeId: string;
  collegeName: string;
  degreeType: DegreeType;
  major: string;
  homeState: string;
  housing: HousingOption | '';
  familyIncome: number;
  parentContribution: number;
  workContribution: number;
  externalScholarship: number;
}
