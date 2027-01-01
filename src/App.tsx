import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  Loader2,
  RefreshCw,
  Scale,
  Wallet,
} from 'lucide-react';
import {
  fetchCollegesByState,
  fetchMajorsForCollege,
  generateLoanPlan,
  GradBuddyApiError,
} from './api/gradbuddy';
import { CollegeMathTab, PinnedScenario } from './components/CollegeMathTab';
import { Header } from './components/Header';
import { MonthSevenTab } from './components/MonthSevenTab';
import { PaydayRealityTab } from './components/PaydayRealityTab';
import { SchoolBar } from './components/SchoolBar';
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

type ActiveTab = 'payday' | 'cliff' | 'math';

const INITIAL_PRESET = PRESET_SCENARIOS[0];
const TAB_ORDER: ActiveTab[] = ['payday', 'cliff', 'math'];

export default function App() {
  const [lang, setLang] = useState<Lang>('en');
  const [activeTab, setActiveTab] = useState<ActiveTab>('payday');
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
  const baselineCacheRef = useRef<Map<string, PlanResponse>>(new Map());
  const toastTimer = useRef<number | null>(null);
  const t = UI_TEXT[lang];

  const getBaselineKey = (s: StudentInput) =>
    [s.collegeId, s.degreeType, s.major, s.homeState, s.housing, s.familyIncome].join('|');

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

  const runSimulation = useCallback(async (studentInput: StudentInput) => {
    const seq = ++requestSeq.current;
    const baseKey = getBaselineKey(studentInput);
    const hasExtraFunding =
      studentInput.parentContribution > 0 ||
      studentInput.workContribution > 0 ||
      studentInput.externalScholarship > 0;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await generateLoanPlan(studentInput);
      if (seq !== requestSeq.current) return;
      setPlan(res.plan);
      setPreservedAidAmount(res.preservedAidAmount);
      setUsedTwoStepFlow(res.usedTwoStepScholarshipFlow);

      if (!hasExtraFunding) {
        baselineCacheRef.current.set(baseKey, res.plan);
        setBaselinePlan(res.plan);
      } else {
        const cached = baselineCacheRef.current.get(baseKey);
        if (cached) {
          setBaselinePlan(cached);
        } else {
          void generateLoanPlan({
            ...studentInput,
            parentContribution: 0,
            workContribution: 0,
            externalScholarship: 0,
          })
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
        await Promise.all([
          loadColleges(INITIAL_PRESET.input.collegeState),
          loadMajors(INITIAL_PRESET.input.collegeId, INITIAL_PRESET.input.degreeType),
          runSimulation(INITIAL_PRESET.input),
        ]);
      } catch {
        // Error surfaced in runSimulation
      }
    })();
  }, [loadColleges, loadMajors, runSimulation]);

  const handleSelectPreset = async (preset: PresetScenario) => {
    setActivePresetId(preset.id);
    setInput(preset.input);
    setCityId(preset.cityId);
    setLifestyle({
      housing: preset.housingChoice,
      food: preset.foodChoice,
      transit: preset.transitChoice,
      onParentsInsurance: preset.onParentsInsurance,
      contribute401k: preset.contribute401k,
    });
    setRepaymentMode('recommended');
    void loadColleges(preset.input.collegeState).catch(() => {});
    void loadMajors(preset.input.collegeId, preset.input.degreeType).catch(() => {});
    await runSimulation(preset.input);
  };

  const handleStateChange = async (stateCode: string) => {
    setActivePresetId(null);
    setInput((prev) => ({ ...prev, collegeState: stateCode, homeState: stateCode }));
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
        homeState: stateCode,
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
    setActivePresetId(null);
    setInput((prev) => ({ ...prev, [key]: value }));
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

  const currentPinId = useMemo(() => {
    if (!plan || !simulation) return '';
    return [
      plan.context.college_id,
      plan.context.cip_code,
      activeCity.id,
      simulation.selectedRepayment.mode,
      lifestyle.housing,
      lifestyle.onParentsInsurance ? 'ins1' : 'ins0',
      input.workContribution,
    ].join('|');
  }, [plan, simulation, activeCity.id, lifestyle.housing, lifestyle.onParentsInsurance, input.workContribution]);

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
      ? lang === 'en'
        ? 'Exempt'
        : '免审'
      : simulation.landlordCheck.passed
        ? lang === 'en'
          ? 'Approved'
          : '通过'
        : lang === 'en'
          ? 'Guarantor'
          : '需担保';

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
      lang === 'en'
        ? `Pinned to Compare (${nextCount}/3)`
        : `已固定到对比 (${nextCount}/3)`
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
    setActiveTab('payday');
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

  return (
    <div className="app-shell">
      <Header
        lang={lang}
        onToggleLang={() => setLang((l) => (l === 'en' ? 'zh' : 'en'))}
        pinnedCount={pinned.length}
        onOpenCompare={() => setActiveTab('math')}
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
          onSubmit={() => void runSimulation(input)}
        />

        <div
          className="tabs-bar"
          role="tablist"
          aria-label="Simulator views"
          style={{ ['--active-idx' as string]: activeTabIndex }}
        >
          <span className="tab-glider" aria-hidden="true" />
          {([
            { id: 'payday', label: t.tabPayday, Icon: Wallet },
            { id: 'cliff', label: t.tabCliff, Icon: CalendarClock },
            { id: 'math', label: t.tabMath, Icon: Scale },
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
              {id === 'math' && pinned.length > 0 && (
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
            {activeTab === 'payday' && (
              <div id="panel-payday" role="tabpanel" aria-labelledby="tab-payday">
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
                  onPinScenario={handlePinScenario}
                />
              </div>
            )}

            {activeTab === 'cliff' && (
              <div id="panel-cliff" role="tabpanel" aria-labelledby="tab-cliff">
                <MonthSevenTab
                  lang={lang}
                  sim={simulation}
                  useGracePeriod={useGracePeriod}
                  activeShockIds={activeShockIds}
                  onToggleGracePeriod={() => setUseGracePeriod((v) => !v)}
                  onRepaymentModeChange={setRepaymentMode}
                  onToggleShock={(id) =>
                    setActiveShockIds((prev) =>
                      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
                    )
                  }
                />
              </div>
            )}

            {activeTab === 'math' && (
              <div id="panel-math" role="tabpanel" aria-labelledby="tab-math">
                <CollegeMathTab
                  lang={lang}
                  plan={plan}
                  sim={simulation}
                  preservedAidAmount={preservedAidAmount}
                  usedTwoStepScholarshipFlow={usedTwoStepFlow}
                  pinned={pinned}
                  onApplyQuickFix={() => void handleApplyQuickFix()}
                  onRemovePin={(id) => setPinned((prev) => prev.filter((p) => p.id !== id))}
                  onClearPins={() => setPinned([])}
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
              setActiveTab('math');
            }}
          >
            {lang === 'en' ? 'View' : '查看'}
          </button>
        </div>
      )}
    </div>
  );
}
