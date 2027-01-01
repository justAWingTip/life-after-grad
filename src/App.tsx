import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Loader2,
  RefreshCw,
  Scale,
  ShieldAlert,
  UserRound,
} from 'lucide-react';
import {
  fetchCollegesByState,
  fetchMajorsForCollege,
  generateLoanPlan,
  GradBuddyApiError,
  pickSmartCompareCollege,
} from './api/gradbuddy';
import { CompareTab, PinnedScenario } from './components/CompareTab';
import { Header } from './components/Header';
import { IntroView } from './components/IntroView';
import { PaydayRealityTab } from './components/PaydayRealityTab';
import { SchoolBar } from './components/SchoolBar';
import { TrapsAndParentTab } from './components/TrapsAndParentTab';
import { CITIES } from './data/cities';
import { PRESET_SCENARIOS, PresetScenario } from './data/presets';
import { LifestyleState, simulateFirstYearBudget } from './engine/budgetEngine';
import { Lang, UI_TEXT } from './i18n/translations';
import {
  CollegeSummary,
  DegreeType,
  MajorSummary,
  PlanResponse,
  RepaymentMode,
  StudentInput,
} from './types/gradbuddy';

type ActiveTab = 'life' | 'compare' | 'traps';

const INITIAL_PRESET = PRESET_SCENARIOS[0];
const TAB_ORDER: ActiveTab[] = ['life', 'compare', 'traps'];

function buildBaselineInput(s: StudentInput): StudentInput {
  return {
    ...s,
    housing: 'on_campus',
    parentContribution: 0,
    workContribution: 0,
    externalScholarship: 0,
  };
}

export default function App() {
  const [lang, setLang] = useState<Lang>('en');
  const [view, setView] = useState<'intro' | 'simulator'>('intro');
  const [activeTab, setActiveTab] = useState<ActiveTab>('life');
  const [activePresetId, setActivePresetId] = useState<string | null>(INITIAL_PRESET.id);
  const [input, setInput] = useState<StudentInput>(INITIAL_PRESET.input);

  const [colleges, setColleges] = useState<CollegeSummary[]>([]);
  const [majors, setMajors] = useState<MajorSummary[]>([]);
  const [loadingColleges, setLoadingColleges] = useState(false);
  const [loadingMajors, setLoadingMajors] = useState(false);

  const [plan, setPlan] = useState<PlanResponse | null>(null);
  const [baselinePlan, setBaselinePlan] = useState<PlanResponse | null>(null);
  const [preservedAidAmount, setPreservedAidAmount] = useState(0);
  const [usedTwoStepFlow, setUsedTwoStepFlow] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Side-by-side comparison state (Tab 2)
  const [compareInput, setCompareInput] = useState<StudentInput>({
    ...INITIAL_PRESET.input,
    collegeId: '',
    collegeName: '',
  });
  const [compareColleges, setCompareColleges] = useState<CollegeSummary[]>([]);
  const [compareMajors, setCompareMajors] = useState<MajorSummary[]>([]);
  const [comparePlan, setComparePlan] = useState<PlanResponse | null>(null);
  const [loadingCompare, setLoadingCompare] = useState(false);
  const [compareError, setCompareError] = useState<string | null>(null);
  const [compareManualLock, setCompareManualLock] = useState(false);

  const [cityId, setCityId] = useState(INITIAL_PRESET.cityId);
  const [repaymentMode, setRepaymentMode] = useState<RepaymentMode>('recommended');
  const [useGracePeriod, setUseGracePeriod] = useState(true);
  const [lifestyle, setLifestyle] = useState<LifestyleState>({
    housing: INITIAL_PRESET.housingChoice,
    food: INITIAL_PRESET.foodChoice,
    transit: INITIAL_PRESET.transitChoice,
    onParentsInsurance: INITIAL_PRESET.onParentsInsurance,
    contribute401k: INITIAL_PRESET.contribute401k,
  });
  const [activeShockIds, setActiveShockIds] = useState<string[]>(['moving-deposit']);
  const [pinned, setPinned] = useState<PinnedScenario[]>([]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const requestSeq = useRef(0);
  const compareSeq = useRef(0);
  const homeStateCustomizedRef = useRef(false);
  const baselineCacheRef = useRef<Map<string, PlanResponse>>(new Map());
  const toastTimer = useRef<number | null>(null);
  const t = UI_TEXT[lang];

  const getBaselineKey = (s: StudentInput) =>
    [s.collegeId, s.degreeType, s.major, s.homeState, s.familyIncome].join('|');

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMsg(null), 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  const loadColleges = useCallback(async (stateCode: string): Promise<CollegeSummary[]> => {
    setLoadingColleges(true);
    try {
      const list = await fetchCollegesByState(stateCode);
      setColleges(list);
      return list;
    } finally {
      setLoadingColleges(false);
    }
  }, []);

  const loadMajors = useCallback(
    async (unitId: string, degreeType: DegreeType): Promise<MajorSummary[]> => {
      setLoadingMajors(true);
      try {
        const res = await fetchMajorsForCollege(unitId, degreeType);
        setMajors(res.majors);
        return res.majors;
      } finally {
        setLoadingMajors(false);
      }
    },
    []
  );

  const runComparePlan = useCallback(async (nextCompareInput: StudentInput) => {
    const seq = ++compareSeq.current;
    setLoadingCompare(true);
    setCompareError(null);
    try {
      const res = await generateLoanPlan(nextCompareInput);
      if (seq !== compareSeq.current) return;
      setComparePlan(res.plan);
    } catch (err) {
      if (seq !== compareSeq.current) return;
      setCompareError(
        err instanceof Error ? err.message : 'Unable to load comparison school.'
      );
    } finally {
      if (seq === compareSeq.current) setLoadingCompare(false);
    }
  }, []);

  const loadAutoCompare = useCallback(
    async (
      primary: StudentInput,
      wantSector: 'public' | 'private',
      preloadedColleges?: CollegeSummary[]
    ) => {
      const seq = ++compareSeq.current;
      setLoadingCompare(true);
      setCompareError(null);
      try {
        const targetState = wantSector === 'public' ? primary.homeState : primary.collegeState;
        const canReusePreloaded =
          preloadedColleges &&
          preloadedColleges.length > 0 &&
          targetState === primary.collegeState;
        const list = canReusePreloaded
          ? preloadedColleges
          : await fetchCollegesByState(targetState);
        if (seq !== compareSeq.current) return;
        setCompareColleges(list);

        const picked = pickSmartCompareCollege(list, primary.collegeId, wantSector);
        if (!picked) {
          setLoadingCompare(false);
          return;
        }
        const deg = picked.degrees.includes('bachelors') ? 'bachelors' : picked.degrees[0];
        const majorRes = await fetchMajorsForCollege(picked.unit_id, deg);
        if (seq !== compareSeq.current) return;
        setCompareMajors(majorRes.majors);

        const matchingMajor =
          majorRes.majors.find(
            (m) => m.name.toLowerCase() === primary.major.toLowerCase()
          ) ??
          majorRes.majors.find((m) => m.at_school) ??
          majorRes.majors[0];

        const nextInput: StudentInput = {
          collegeState: targetState,
          collegeId: picked.unit_id,
          collegeName: picked.name,
          degreeType: deg,
          major: matchingMajor?.name ?? primary.major,
          homeState: primary.homeState,
          housing: 'on_campus',
          familyIncome: primary.familyIncome,
          parentContribution: 0,
          workContribution: 0,
          externalScholarship: 0,
        };
        setCompareInput(nextInput);

        const planRes = await generateLoanPlan(nextInput);
        if (seq !== compareSeq.current) return;
        setComparePlan(planRes.plan);
      } catch (err) {
        if (seq !== compareSeq.current) return;
        setCompareError(
          err instanceof Error ? err.message : 'Unable to load comparison school.'
        );
      } finally {
        if (seq === compareSeq.current) setLoadingCompare(false);
      }
    },
    []
  );

  const runSimulation = useCallback(async (studentInput: StudentInput) => {
    const seq = ++requestSeq.current;
    const baseKey = getBaselineKey(studentInput);
    const isBaseline =
      studentInput.housing === 'on_campus' &&
      studentInput.parentContribution === 0 &&
      studentInput.workContribution === 0 &&
      studentInput.externalScholarship === 0;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await generateLoanPlan(studentInput);
      if (seq !== requestSeq.current) return;
      setPlan(res.plan);
      setPreservedAidAmount(res.preservedAidAmount);
      setUsedTwoStepFlow(res.usedTwoStepScholarshipFlow);

      if (isBaseline) {
        baselineCacheRef.current.set(baseKey, res.plan);
        setBaselinePlan(res.plan);
      } else {
        const cached = baselineCacheRef.current.get(baseKey);
        if (cached) {
          setBaselinePlan(cached);
        } else {
          void generateLoanPlan(buildBaselineInput(studentInput))
            .then((baseRes) => {
              baselineCacheRef.current.set(baseKey, baseRes.plan);
              if (seq === requestSeq.current) {
                setBaselinePlan(baseRes.plan);
              }
            })
            .catch(() => {});
        }
      }
    } catch (err) {
      if (seq !== requestSeq.current) return;
      if (err instanceof GradBuddyApiError) {
        const hint =
          err.closest && err.closest.length > 0
            ? ` Closest: ${err.closest
                .slice(0, 3)
                .map((c) => c.label)
                .join(', ')}`
            : '';
        setErrorMsg(`${err.message}${hint}`);
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to reach GradBuddy API.');
      }
    } finally {
      if (seq === requestSeq.current) setSubmitting(false);
    }
  }, []);

  useEffect(() => {
    void (async () => {
      try {
        const [collegeList] = await Promise.all([
          loadColleges(INITIAL_PRESET.input.collegeState),
          loadMajors(INITIAL_PRESET.input.collegeId, INITIAL_PRESET.input.degreeType),
          runSimulation(INITIAL_PRESET.input),
        ]);
        void loadAutoCompare(
          INITIAL_PRESET.input,
          INITIAL_PRESET.compareHint === 'in-state-public' ? 'public' : 'private',
          collegeList
        );
      } catch {
        // Error surfaced in runSimulation
      }
    })();
  }, [loadColleges, loadMajors, runSimulation, loadAutoCompare]);

  const handleSelectPreset = async (preset: PresetScenario) => {
    homeStateCustomizedRef.current = false;
    setActivePresetId(preset.id);
    setInput(preset.input);
    setCityId(preset.cityId);
    setCompareManualLock(false);
    setLifestyle({
      housing: preset.housingChoice,
      food: preset.foodChoice,
      transit: preset.transitChoice,
      onParentsInsurance: preset.onParentsInsurance,
      contribute401k: preset.contribute401k,
    });
    setRepaymentMode('recommended');
    const collegePromise = loadColleges(preset.input.collegeState).catch(() => []);
    void loadMajors(preset.input.collegeId, preset.input.degreeType).catch(() => {});
    await runSimulation(preset.input);
    const list = await collegePromise;
    void loadAutoCompare(
      preset.input,
      preset.compareHint === 'in-state-public' ? 'public' : 'private',
      list
    );
  };

  const handleStateChange = async (stateCode: string) => {
    setActivePresetId(null);
    const keepCustomHome = homeStateCustomizedRef.current;
    setInput((prev) => ({
      ...prev,
      collegeState: stateCode,
      homeState: !keepCustomHome && prev.homeState === prev.collegeState ? stateCode : prev.homeState,
    }));
    try {
      const list = await loadColleges(stateCode);
      const first = list[0];
      if (!first) return;
      const deg = first.degrees.includes('bachelors') ? 'bachelors' : first.degrees[0];
      const nextMajors = await loadMajors(first.unit_id, deg);
      const pickMajor = nextMajors.find((m) => m.at_school) ?? nextMajors[0];
      setInput((prev) => ({
        ...prev,
        collegeState: stateCode,
        homeState: !keepCustomHome && prev.homeState === prev.collegeState ? stateCode : prev.homeState,
        collegeId: first.unit_id,
        collegeName: first.name,
        degreeType: deg,
        major: pickMajor?.name ?? prev.major,
      }));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load colleges.');
    }
  };

  const handleCollegeChange = async (collegeId: string) => {
    setActivePresetId(null);
    const school = colleges.find((c) => c.unit_id === collegeId);
    if (!school) return;
    const deg = school.degrees.includes('bachelors') ? 'bachelors' : school.degrees[0];
    setInput((prev) => ({
      ...prev,
      collegeId,
      collegeName: school.name,
      degreeType: deg,
    }));
    try {
      const nextMajors = await loadMajors(collegeId, deg);
      const keep = nextMajors.find((m) => m.name === input.major);
      const pickMajor = keep ?? nextMajors.find((m) => m.at_school) ?? nextMajors[0];
      if (pickMajor) {
        setInput((prev) => ({ ...prev, major: pickMajor.name }));
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load majors.');
    }
  };

  const handleDegreeChange = async (degreeType: DegreeType) => {
    setActivePresetId(null);
    setInput((prev) => ({ ...prev, degreeType }));
    try {
      const nextMajors = await loadMajors(input.collegeId, degreeType);
      const pickMajor = nextMajors.find((m) => m.at_school) ?? nextMajors[0];
      if (pickMajor) {
        setInput((prev) => ({ ...prev, major: pickMajor.name }));
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load majors.');
    }
  };

  const handleFieldChange = <K extends keyof StudentInput>(key: K, value: StudentInput[K]) => {
    if (key === 'homeState') {
      homeStateCustomizedRef.current = true;
    }
    setActivePresetId(null);
    setInput((prev) => ({ ...prev, [key]: value }));
  };

  // Compare Tab handlers
  const handleCompareStateChange = async (stateCode: string) => {
    setCompareManualLock(true);
    setCompareError(null);
    setLoadingCompare(true);
    try {
      const list = await fetchCollegesByState(stateCode);
      setCompareColleges(list);
      const picked =
        pickSmartCompareCollege(list, input.collegeId, 'public') ?? list[0];
      if (!picked) {
        setLoadingCompare(false);
        return;
      }
      const deg = picked.degrees.includes('bachelors') ? 'bachelors' : picked.degrees[0];
      const mRes = await fetchMajorsForCollege(picked.unit_id, deg);
      setCompareMajors(mRes.majors);
      const matchingMajor =
        mRes.majors.find((m) => m.name.toLowerCase() === input.major.toLowerCase()) ??
        mRes.majors.find((m) => m.at_school) ??
        mRes.majors[0];
      const nextInput: StudentInput = {
        collegeState: stateCode,
        collegeId: picked.unit_id,
        collegeName: picked.name,
        degreeType: deg,
        major: matchingMajor?.name ?? input.major,
        homeState: input.homeState,
        housing: 'on_campus',
        familyIncome: input.familyIncome,
        parentContribution: 0,
        workContribution: 0,
        externalScholarship: 0,
      };
      setCompareInput(nextInput);
      await runComparePlan(nextInput);
    } catch (err) {
      setCompareError(err instanceof Error ? err.message : 'Failed to load colleges.');
      setLoadingCompare(false);
    }
  };

  const handleCompareCollegeChange = async (collegeId: string) => {
    setCompareManualLock(true);
    const school = compareColleges.find((c) => c.unit_id === collegeId);
    if (!school) return;
    const deg = school.degrees.includes('bachelors') ? 'bachelors' : school.degrees[0];
    setLoadingCompare(true);
    setCompareError(null);
    try {
      const mRes = await fetchMajorsForCollege(collegeId, deg);
      setCompareMajors(mRes.majors);
      const matchingMajor =
        mRes.majors.find((m) => m.name.toLowerCase() === compareInput.major.toLowerCase()) ??
        mRes.majors.find((m) => m.name.toLowerCase() === input.major.toLowerCase()) ??
        mRes.majors.find((m) => m.at_school) ??
        mRes.majors[0];
      const nextInput: StudentInput = {
        ...compareInput,
        collegeId,
        collegeName: school.name,
        degreeType: deg,
        major: matchingMajor?.name ?? compareInput.major,
        familyIncome: input.familyIncome,
      };
      setCompareInput(nextInput);
      await runComparePlan(nextInput);
    } catch (err) {
      setCompareError(err instanceof Error ? err.message : 'Failed to load majors.');
      setLoadingCompare(false);
    }
  };

  const handleCompareMajorChange = async (majorName: string) => {
    setCompareManualLock(true);
    const nextInput: StudentInput = {
      ...compareInput,
      major: majorName,
      familyIncome: input.familyIncome,
    };
    setCompareInput(nextInput);
    await runComparePlan(nextInput);
  };

  const handleAutoInStatePublic = () => {
    setCompareManualLock(false);
    void loadAutoCompare(input, 'public');
  };

  const handleSwapToCompare = async () => {
    if (!comparePlan) return;
    const prevPrimary = input;
    const nextPrimary = { ...compareInput, familyIncome: input.familyIncome };
    setActivePresetId(null);
    setInput(nextPrimary);
    setCompareInput(prevPrimary);
    setComparePlan(plan);
    setCompareManualLock(true);
    void loadColleges(nextPrimary.collegeState).catch(() => {});
    void loadMajors(nextPrimary.collegeId, nextPrimary.degreeType).catch(() => {});
    void fetchCollegesByState(prevPrimary.collegeState)
      .then((list) => setCompareColleges(list))
      .catch(() => {});
    void fetchMajorsForCollege(prevPrimary.collegeId, prevPrimary.degreeType)
      .then((res) => setCompareMajors(res.majors))
      .catch(() => {});
    await runSimulation(nextPrimary);
    setActiveTab('life');
    showToast(
      lang === 'en'
        ? `Switched main plan to ${nextPrimary.collegeName}`
        : `已将主方案切换为 ${nextPrimary.collegeName}`
    );
  };

  const activeCity = useMemo(
    () => CITIES.find((c) => c.id === cityId) ?? CITIES[0],
    [cityId]
  );

  const simulation = useMemo(() => {
    if (!plan) return null;
    return simulateFirstYearBudget(
      plan,
      activeCity,
      lifestyle,
      repaymentMode,
      activeShockIds,
      useGracePeriod
    );
  }, [plan, activeCity, lifestyle, repaymentMode, activeShockIds, useGracePeriod]);

  const compareSim = useMemo(() => {
    if (!comparePlan) return null;
    return simulateFirstYearBudget(
      comparePlan,
      activeCity,
      lifestyle,
      repaymentMode,
      activeShockIds,
      useGracePeriod
    );
  }, [comparePlan, activeCity, lifestyle, repaymentMode, activeShockIds, useGracePeriod]);

  const baselineSim = useMemo(() => {
    if (!baselinePlan) return null;
    return simulateFirstYearBudget(
      baselinePlan,
      activeCity,
      lifestyle,
      repaymentMode,
      activeShockIds,
      useGracePeriod
    );
  }, [baselinePlan, activeCity, lifestyle, repaymentMode, activeShockIds, useGracePeriod]);

  const handleToggleActionMove = async (
    field: 'workContribution' | 'externalScholarship' | 'parentContribution',
    targetAmount: number
  ) => {
    const nextVal = input[field] > 0 ? 0 : targetAmount;
    const nextInput: StudentInput = { ...input, [field]: nextVal };
    setActivePresetId(null);
    setInput(nextInput);
    await runSimulation(nextInput);
  };

  const handleToggleCommuteHome = async () => {
    const nextHousing =
      input.housing === 'off_campus_with_family' ? 'on_campus' : 'off_campus_with_family';
    const nextInput: StudentInput = { ...input, housing: nextHousing };
    setActivePresetId(null);
    setInput(nextInput);
    await runSimulation(nextInput);
  };

  const handleSubmitPrimary = (overrideInput?: StudentInput) => {
    const target = overrideInput ?? input;
    void runSimulation(target);
    if (!compareManualLock) {
      const currentSchool = colleges.find((c) => c.unit_id === target.collegeId);
      const isInStatePublic =
        currentSchool?.sector === 'public' && target.collegeState === target.homeState;
      const wantSector = isInStatePublic ? 'private' : 'public';
      void loadAutoCompare(target, wantSector);
    } else if (compareInput.collegeId) {
      void runComparePlan({
        ...compareInput,
        homeState: target.homeState,
        familyIncome: target.familyIncome,
      });
    }
  };

  const currentPinId = useMemo(() => {
    if (!plan || !simulation) return '';
    return [
      plan.context.college_id,
      plan.context.cip_code,
      activeCity.id,
      simulation.selectedRepayment.mode,
      lifestyle.housing,
      input.housing || 'def',
      input.workContribution,
    ].join('|');
  }, [plan, simulation, activeCity.id, lifestyle.housing, input.housing, input.workContribution]);

  const isPinned = pinned.some((p) => p.id === currentPinId);

  const handlePinScenario = () => {
    if (!plan || !simulation) return;
    if (isPinned) {
      setPinned((prev) => prev.filter((p) => p.id !== currentPinId));
      return;
    }
    const modeLabel =
      simulation.selectedRepayment.mode === 'recommended'
        ? t.modeRecommended
        : simulation.selectedRepayment.mode === 'lowest_fixed'
          ? t.modeLowestFixed
          : t.modeMinimum;
    const landlordStatus = simulation.landlordCheck.exempt
      ? t.qMoveOutExempt
      : simulation.landlordCheck.passed
        ? t.qMoveOutPass
        : t.qMoveOutFail;

    const item: PinnedScenario = {
      id: currentPinId,
      label: `${plan.context.college_name} · ${plan.person.major}`,
      cityLabel: `${activeCity.name}, ${activeCity.state}`,
      repaymentLabel: modeLabel,
      weeklyFreeCash: simulation.weeklyFreeCash,
      ownPaycheckTime: simulation.ownPaycheckTime,
      landlordStatus,
      borrowed: simulation.selectedRepayment.totalBorrowed,
      totalInterest: simulation.selectedRepayment.totalInterest,
      debtFreeYear: simulation.selectedRepayment.debtFreeYear,
    };
    const nextCount = Math.min(3, pinned.length + 1);
    setPinned((prev) => [item, ...prev].slice(0, 3));
    showToast(
      lang === 'en' ? `Saved to shortlist (${nextCount}/3)` : `已存进备选清单 (${nextCount}/3)`
    );
  };

  const handleApplyQuickFix = async () => {
    const nextInput: StudentInput = {
      ...input,
      workContribution: Math.max(input.workContribution, 3500),
    };
    setActivePresetId(null);
    setInput(nextInput);
    setLifestyle((prev) => ({
      ...prev,
      housing: 'roommates',
      transit: 'transit',
      onParentsInsurance: true,
    }));
    setRepaymentMode('lowest_fixed');
    setActiveTab('life');
    await runSimulation(nextInput);
  };

  const handleTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setActiveTab(TAB_ORDER[(idx + 1) % TAB_ORDER.length]);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setActiveTab(TAB_ORDER[(idx - 1 + TAB_ORDER.length) % TAB_ORDER.length]);
    }
  };

  const activeTabIndex = TAB_ORDER.indexOf(activeTab);

  const enterSimulator = (targetTab: ActiveTab = 'life') => {
    setActiveTab(targetTab);
    setView('simulator');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePickPresetFromIntro = (preset: PresetScenario) => {
    setActiveTab('life');
    setView('simulator');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    void handleSelectPreset(preset);
  };

  if (view === 'intro') {
    return (
      <IntroView
        lang={lang}
        onToggleLang={() => setLang((l) => (l === 'en' ? 'zh' : 'en'))}
        onEnterSimulator={enterSimulator}
        onPickPresetAndEnter={handlePickPresetFromIntro}
        dataReady={Boolean(plan)}
      />
    );
  }

  return (
    <div className="app-shell">
      <Header
        lang={lang}
        onToggleLang={() => setLang((l) => (l === 'en' ? 'zh' : 'en'))}
        pinnedCount={pinned.length}
        onOpenCompare={() => setActiveTab('compare')}
        onBackToIntro={() => {
          setView('intro');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      <main>
        <SchoolBar
          lang={lang}
          activePresetId={activePresetId}
          input={input}
          colleges={colleges}
          majors={majors}
          loadingColleges={loadingColleges}
          loadingMajors={loadingMajors}
          submitting={submitting}
          onSelectPreset={(preset) => void handleSelectPreset(preset)}
          onStateChange={(s) => void handleStateChange(s)}
          onCollegeChange={(id) => void handleCollegeChange(id)}
          onDegreeChange={(d) => void handleDegreeChange(d)}
          onFieldChange={handleFieldChange}
          onSubmit={handleSubmitPrimary}
        />

        <div
          className="tabs-bar"
          role="tablist"
          aria-label="Simulator views"
          style={{ ['--active-idx' as string]: activeTabIndex }}
        >
          <span className="tab-glider" aria-hidden="true" />
          {([
            { id: 'life', label: t.tabLife, Icon: UserRound },
            { id: 'compare', label: t.tabCompare, Icon: Scale },
            { id: 'traps', label: t.tabTraps, Icon: ShieldAlert },
          ] as const).map(({ id, label, Icon }, idx) => (
            <button
              key={id}
              id={`tab-${id}`}
              type="button"
              role="tab"
              aria-selected={activeTab === id}
              aria-controls={`panel-${id}`}
              tabIndex={activeTab === id ? 0 : -1}
              className="tab-btn"
              onClick={() => setActiveTab(id)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
            >
              <Icon size={15} aria-hidden="true" />
              <span>{label}</span>
              {id === 'compare' && pinned.length > 0 && (
                <span className="badge-count tabular">{pinned.length}</span>
              )}
            </button>
          ))}
        </div>

        {errorMsg && (
          <div role="alert" className="notice-banner error" style={{ marginBottom: 14 }}>
            <span>{errorMsg}</span>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => void runSimulation(input)}
            >
              <RefreshCw size={14} aria-hidden="true" />
              <span>{t.simulateBtn}</span>
            </button>
          </div>
        )}

        {plan?.outcome.kind === 'no-plan' && (
          <div role="status" className="notice-banner warn" style={{ marginBottom: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <AlertTriangle size={17} aria-hidden="true" />
              <span>
                <strong>{t.noPlanTitle}.</strong> {t.noPlanNote}
              </span>
            </div>
          </div>
        )}

        {!simulation || !plan ? (
          <div className="card loading-state">
            <Loader2 size={20} className="spin" aria-hidden="true" />
            <span>{t.updatingBtn}</span>
          </div>
        ) : (
          <div key={activeTab} className="tab-panel-animate">
            {activeTab === 'life' && (
              <div id="panel-life" role="tabpanel" aria-labelledby="tab-life">
                <PaydayRealityTab
                  lang={lang}
                  plan={plan}
                  sim={simulation}
                  baselineSim={baselineSim}
                  input={input}
                  submitting={submitting}
                  city={activeCity}
                  lifestyle={lifestyle}
                  isPinned={isPinned}
                  onCityChange={setCityId}
                  onLifestyleChange={(key, value) =>
                    setLifestyle((prev) => ({ ...prev, [key]: value }))
                  }
                  onToggleActionMove={(field, amt) => void handleToggleActionMove(field, amt)}
                  onToggleCommuteHome={() => void handleToggleCommuteHome()}
                  onPinScenario={handlePinScenario}
                  onOpenCompare={() => setActiveTab('compare')}
                />
              </div>
            )}

            {activeTab === 'compare' && (
              <div id="panel-compare" role="tabpanel" aria-labelledby="tab-compare">
                <CompareTab
                  lang={lang}
                  homeState={input.homeState}
                  primaryPlan={plan}
                  primarySim={simulation}
                  compareInput={compareInput}
                  comparePlan={comparePlan}
                  compareSim={compareSim}
                  compareColleges={compareColleges}
                  compareMajors={compareMajors}
                  loadingCompare={loadingCompare}
                  compareError={compareError}
                  onCompareStateChange={(s) => void handleCompareStateChange(s)}
                  onCompareCollegeChange={(id) => void handleCompareCollegeChange(id)}
                  onCompareMajorChange={(m) => void handleCompareMajorChange(m)}
                  onAutoInStatePublic={handleAutoInStatePublic}
                  onRetryCompare={() => void runComparePlan(compareInput)}
                  onSwapToCompare={() => void handleSwapToCompare()}
                  pinned={pinned}
                  onRemovePin={(id) => setPinned((prev) => prev.filter((p) => p.id !== id))}
                  onClearPins={() => setPinned([])}
                />
              </div>
            )}

            {activeTab === 'traps' && (
              <div id="panel-traps" role="tabpanel" aria-labelledby="tab-traps">
                <TrapsAndParentTab
                  lang={lang}
                  plan={plan}
                  sim={simulation}
                  comparePlan={comparePlan}
                  compareSim={compareSim}
                  useGracePeriod={useGracePeriod}
                  activeShockIds={activeShockIds}
                  preservedAidAmount={preservedAidAmount}
                  usedTwoStepScholarshipFlow={usedTwoStepFlow}
                  onToggleGracePeriod={() => setUseGracePeriod((v) => !v)}
                  onRepaymentModeChange={setRepaymentMode}
                  onToggleShock={(id) =>
                    setActiveShockIds((prev) =>
                      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
                    )
                  }
                  onApplyQuickFix={() => void handleApplyQuickFix()}
                  onNotify={showToast}
                />
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="site-footer">
        <span>{t.footerNote}</span>
        <span className="partner-tag">Cosmo Hacks 2026 · Middle/High School</span>
      </footer>

      {toastMsg && (
        <div role="status" aria-live="polite" className="toast-banner">
          <span>{toastMsg}</span>
          <button
            type="button"
            className="toast-action"
            onClick={() => {
              setToastMsg(null);
              setActiveTab('compare');
            }}
          >
            {lang === 'en' ? 'View' : '查看'}
          </button>
        </div>
      )}
    </div>
  );
}
