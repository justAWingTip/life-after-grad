import {
  CollegeSummary,
  DegreeType,
  MajorsResponse,
  PlanResponse,
  StudentInput,
} from '../types/gradbuddy';

const BASE_URL = 'https://plan.gradbuddy.io';
const PARTNER_ID = 'lifeaftergrad';

const collegesCache = new Map<string, CollegeSummary[]>();
const majorsCache = new Map<string, MajorsResponse>();

export class GradBuddyApiError extends Error {
  status: number;
  field?: string;
  closest?: Array<{ value: string; label: string }>;
  reason?: string;

  constructor(
    message: string,
    status: number,
    extra?: {
      field?: string;
      closest?: Array<{ value: string; label: string }>;
      reason?: string;
    }
  ) {
    super(message);
    this.name = 'GradBuddyApiError';
    this.status = status;
    this.field = extra?.field;
    this.closest = extra?.closest;
    this.reason = extra?.reason;
  }
}

async function parseError(res: Response): Promise<GradBuddyApiError> {
  try {
    const data = (await res.json()) as {
      error?: string;
      field?: string;
      closest?: Array<{ value: string; label: string }>;
      reason?: string;
    };
    return new GradBuddyApiError(
      data.error || `GradBuddy API error (${res.status})`,
      res.status,
      { field: data.field, closest: data.closest, reason: data.reason }
    );
  } catch {
    return new GradBuddyApiError(`GradBuddy API returned HTTP ${res.status}`, res.status);
  }
}

export async function fetchCollegesByState(stateCode: string): Promise<CollegeSummary[]> {
  const key = stateCode.toUpperCase();
  const cached = collegesCache.get(key);
  if (cached) return cached;

  const res = await fetch(`${BASE_URL}/v1/colleges?state=${encodeURIComponent(key)}`);
  if (!res.ok) throw await parseError(res);

  const list = (await res.json()) as CollegeSummary[];
  // Prioritize 4-year colleges so users immediately see familiar campuses.
  const sorted = [...list].sort((a, b) => {
    const aB = a.degrees.includes('bachelors') ? 0 : 1;
    const bB = b.degrees.includes('bachelors') ? 0 : 1;
    if (aB !== bB) return aB - bB;
    return a.name.localeCompare(b.name);
  });
  collegesCache.set(key, sorted);
  return sorted;
}

export async function fetchMajorsForCollege(
  unitId: string,
  degreeType: DegreeType
): Promise<MajorsResponse> {
  const key = `${unitId}:${degreeType}`;
  const cached = majorsCache.get(key);
  if (cached) return cached;

  const res = await fetch(
    `${BASE_URL}/v1/colleges/${encodeURIComponent(unitId)}/majors?degree_type=${encodeURIComponent(degreeType)}`
  );
  if (!res.ok) throw await parseError(res);

  const data = (await res.json()) as MajorsResponse;
  const sorted = {
    ...data,
    majors: [...data.majors].sort((a, b) => {
      const aReported = a.at_school ? 0 : 1;
      const bReported = b.at_school ? 0 : 1;
      if (aReported !== bReported) return aReported - bReported;
      return a.name.localeCompare(b.name);
    }),
  };
  majorsCache.set(key, sorted);
  return sorted;
}

function buildBasePerson(input: StudentInput): Record<string, unknown> {
  const person: Record<string, unknown> = {
    college: input.collegeId,
    major: input.major,
    degree_type: input.degreeType,
    state: input.homeState,
    family_income: Math.max(0, Math.round(input.familyIncome)),
  };
  if (input.housing) {
    person.housing = input.housing;
  }
  if (input.parentContribution > 0) {
    person.parent_contribution = Math.round(input.parentContribution);
  }
  if (input.workContribution > 0) {
    person.student_employment_contribution = Math.round(input.workContribution);
  }
  return person;
}

async function postPlan(person: Record<string, unknown>): Promise<PlanResponse> {
  const res = await fetch(`${BASE_URL}/v1/plan`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      partner: PARTNER_ID,
      person,
    }),
  });
  if (!res.ok) throw await parseError(res);
  return (await res.json()) as PlanResponse;
}

/**
 * Calls GradBuddy POST /v1/plan.
 * IMPORTANT: Sending `person.scholarships` replaces GradBuddy's own grant estimate.
 * When `externalScholarship > 0`, we perform the documented two-step flow:
 *   1) Fetch baseline plan without `scholarships` to get estimated aid rows.
 *   2) Re-submit with those estimated rows PLUS the user's external scholarship.
 */
export async function generateLoanPlan(input: StudentInput): Promise<{
  plan: PlanResponse;
  preservedAidAmount: number;
  usedTwoStepScholarshipFlow: boolean;
}> {
  const basePerson = buildBasePerson(input);
  const firstPlan = await postPlan(basePerson);

  const estimatedAidRows = firstPlan.person?.scholarships ?? [];
  const preservedAidAmount = estimatedAidRows.reduce((sum, s) => sum + (s.amount || 0), 0);

  if (input.externalScholarship <= 0) {
    return {
      plan: firstPlan,
      preservedAidAmount,
      usedTwoStepScholarshipFlow: false,
    };
  }

  const combinedScholarships = [
    ...estimatedAidRows,
    {
      name: 'External Scholarship',
      amount: Math.round(input.externalScholarship),
      is_recurring: true,
    },
  ];

  const secondPlan = await postPlan({
    ...basePerson,
    scholarships: combinedScholarships,
  });

  return {
    plan: secondPlan,
    preservedAidAmount,
    usedTwoStepScholarshipFlow: true,
  };
}

/**
 * Picks a realistic comparison college straight from live GradBuddy API results.
 * Avoids hardcoded unit IDs so Dream vs. Reality always works for any state.
 */
export function pickSmartCompareCollege(
  colleges: CollegeSummary[],
  excludeUnitId: string,
  wantSector: 'public' | 'private'
): CollegeSummary | null {
  const candidates = colleges.filter(
    (c) => c.unit_id !== excludeUnitId && c.degrees.includes('bachelors')
  );
  if (candidates.length === 0) return null;

  const sectorMatches = candidates.filter((c) => c.sector === wantSector);
  const pool = sectorMatches.length > 0 ? sectorMatches : candidates;

  if (wantSector === 'public') {
    const flagshipRe =
      /university at buffalo|binghamton|stony brook|university of .*|state university/i;
    const weighted = pool.find((c) => flagshipRe.test(c.name));
    if (weighted) return weighted;
  } else {
    const notablePrivateRe = /university|college/i;
    const weighted = pool.find((c) => notablePrivateRe.test(c.name));
    if (weighted) return weighted;
  }

  return pool[0];
}
