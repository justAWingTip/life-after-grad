import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import {
  fetchCollegesByState,
  fetchMajorsForCollege,
  generateLoanPlan,
  GradBuddyApiError,
} from './api/gradbuddy';
import { CompareDeck, PinnedScenario } from './components/CompareDeck';
import { Header } from './components/Header';
import { PresetBar } from './components/PresetBar';
import { RealityDashboard } from './components/RealityDashboard';
import { SetupPanel } from './components/SetupPanel';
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

const INITIAL_PRESET = PRESET_SCENARIOS[0];

export default function App() {
  const [lang, setLang] = useState<Lang>('en');
  const [activePresetId, setActivePresetId] = useState<string | null>(INITIAL_PRESET.id);
  const [input, setInput] = useState<StudentInput>(INITIAL_PRESET.input);

  const [colleges, setColleges] = useState<CollegeSummary[]>([]);
  const [majors, setMajors] = useState<MajorSummary[]>([]);
  const [loadingColleges, setLoadingColleges] = useState(false);
  const [loadingMajors, setLoadingMajors] = useState(false);

  const [plan, setPlan] = useState<PlanResponse | null>(null);
  const [preservedAidAmount, setPreservedAidAmount] = useState(0);
  const [usedTwoStepFlow, setUsedTwoStepFlow] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [cityId, setCityId] = useState(INITIAL_PRESET.cityId);
  const [repaymentMode, setRepaymentMode] = useState<RepaymentMode>('recommended');
  const [lifestyle, setLifestyle] = useState<LifestyleState>({
    housing: INITIAL_PRESET.housingChoice,
    food: INITIAL_PRESET.foodChoice,
    transit: INITIAL_PRESET.transitChoice,
    lifestyle: INITIAL_PRESET.lifestyleChoice,
  });
  const [activeShockIds, setActiveShockIds] = useState<string[]>(['moving-deposit']);
  const [pinned, setPinned] = useState<PinnedScenario[]>([]);

  const requestSeq = useRef(0);
  const t = UI_TEXT[lang];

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
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await generateLoanPlan(studentInput);
      if (seq !== requestSeq.current) return;
      setPlan(res.plan);
      setPreservedAidAmount(res.preservedAidAmount);
      setUsedTwoStepFlow(res.usedTwoStepScholarshipFlow);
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
      lifestyle: preset.lifestyleChoice,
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
      const keepExisting = nextMajors.find((m) => m.name === input.major);
      const pickMajor = keepExisting ?? nextMajors.find((m) => m.at_school) ?? nextMajors[0];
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
    return simulateFirstYearBudget(plan, activeCity, lifestyle, repaymentMode, activeShockIds);
  }, [plan, activeCity, lifestyle, repaymentMode, activeShockIds]);

  const currentPinId = useMemo(() => {
    if (!plan || !simulation) return '';
    return [
      plan.context.college_id,
      plan.context.cip_code,
      activeCity.id,
      simulation.selectedRepayment.mode,
      lifestyle.housing,
      input.workContribution,
      input.externalScholarship,
    ].join('|');
  }, [plan, simulation, activeCity.id, lifestyle.housing, input.workContribution, input.externalScholarship]);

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
    const item: PinnedScenario = {
      id: currentPinId,
      label: `${plan.context.college_name} · ${plan.person.major}`,
      cityLabel: `${activeCity.name}, ${activeCity.state}`,
      repaymentLabel: modeLabel,
      borrowed: simulation.selectedRepayment.totalBorrowed,
      totalInterest: simulation.selectedRepayment.totalInterest,
      monthlyPayment: simulation.selectedRepayment.monthlyPayment,
      surplusMonthly: simulation.surplusMonthly,
      endingBalance12Mo: simulation.endingBalance12Mo,
      debtFreeYear: simulation.selectedRepayment.debtFreeYear,
    };
    setPinned((prev) => [item, ...prev].slice(0, 3));
  };

  const handleApplyQuickFix = async () => {
    const nextInput: StudentInput = {
      ...input,
      workContribution: Math.max(input.workContribution, 3500),
    };
    setActivePresetId(null);
    setInput(nextInput);
    setLifestyle((prev) => ({ ...prev, housing: 'roommates', transit: 'transit' }));
    setRepaymentMode('lowest_fixed');
    await runSimulation(nextInput);
  };

  return (
    <div className="app-shell">
      <Header
        lang={lang}
        onToggleLang={() => setLang((l) => (l === 'en' ? 'zh' : 'en'))}
        pinnedCount={pinned.length}
        onJumpCompare={() =>
          document.getElementById('compare-section')?.scrollIntoView({ behavior: 'smooth' })
        }
      />

      <main>
        <PresetBar
          lang={lang}
          activePresetId={activePresetId}
          loading={submitting}
          onSelectPreset={(preset) => void handleSelectPreset(preset)}
        />

        <div className="workspace-grid">
          <SetupPanel
            lang={lang}
            input={input}
            colleges={colleges}
            majors={majors}
            loadingColleges={loadingColleges}
            loadingMajors={loadingMajors}
            submitting={submitting}
            onStateChange={(s) => void handleStateChange(s)}
            onCollegeChange={(id) => void handleCollegeChange(id)}
            onDegreeChange={(d) => void handleDegreeChange(d)}
            onFieldChange={handleFieldChange}
            onSubmit={() => void runSimulation(input)}
          />

          <div>
            {errorMsg && (
              <div role="alert" className="notice-banner error" style={{ marginBottom: 16 }}>
                <span>{errorMsg}</span>
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => void runSimulation(input)}
                >
                  <RefreshCw size={14} aria-hidden="true" />
                  <span>{t.apiErrorRetry}</span>
                </button>
              </div>
            )}

            {!simulation || !plan ? (
              <div className="card loading-state">
                <Loader2 size={22} className="spin" aria-hidden="true" />
                <span>{t.updatingBtn}</span>
              </div>
            ) : (
              <RealityDashboard
                lang={lang}
                plan={plan}
                sim={simulation}
                city={activeCity}
                lifestyle={lifestyle}
                activeShockIds={activeShockIds}
                preservedAidAmount={preservedAidAmount}
                usedTwoStepScholarshipFlow={usedTwoStepFlow}
                isPinned={isPinned}
                onCityChange={setCityId}
                onLifestyleChange={(key, value) =>
                  setLifestyle((prev) => ({ ...prev, [key]: value }))
                }
                onRepaymentModeChange={setRepaymentMode}
                onToggleShock={(id) =>
                  setActiveShockIds((prev) =>
                    prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
                  )
                }
                onPinScenario={handlePinScenario}
                onApplyQuickFix={() => void handleApplyQuickFix()}
              />
            )}
          </div>
        </div>

        <CompareDeck
          lang={lang}
          items={pinned}
          onRemove={(id) => setPinned((prev) => prev.filter((p) => p.id !== id))}
          onClearAll={() => setPinned([])}
        />
      </main>

      <footer className="site-footer">
        <span>{t.footerNote}</span>
        <span className="partner-tag">Cosmo Hacks 2026 · Middle/High School</span>
      </footer>
    </div>
  );
}
