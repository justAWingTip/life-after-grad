import { useRef, useState } from 'react';
import { Loader2, ShieldCheck, SlidersHorizontal, X } from 'lucide-react';
import { US_STATES } from '../data/cities';
import { PRESET_SCENARIOS, PresetScenario } from '../data/presets';
import { formatMoney } from '../engine/budgetEngine';
import { INCOME_TIERS, Lang, UI_TEXT } from '../i18n/translations';
import {
  CollegeSummary,
  DegreeType,
  HousingOption,
  MajorSummary,
  StudentInput,
} from '../types/gradbuddy';

interface SchoolBarProps {
  lang: Lang;
  activePresetId: string | null;
  input: StudentInput;
  colleges: CollegeSummary[];
  majors: MajorSummary[];
  loadingColleges: boolean;
  loadingMajors: boolean;
  submitting: boolean;
  onSelectPreset: (preset: PresetScenario) => void;
  onStateChange: (stateCode: string) => void;
  onCollegeChange: (collegeId: string) => void;
  onDegreeChange: (degree: DegreeType) => void;
  onFieldChange: <K extends keyof StudentInput>(key: K, value: StudentInput[K]) => void;
  onSubmit: (overrideInput?: StudentInput) => void;
}

const DEGREE_LABELS: Record<DegreeType, { en: string; zh: string }> = {
  bachelors: { en: "Bachelor's", zh: '本科' },
  associates: { en: "Associate's", zh: '副学士' },
  masters: { en: "Master's", zh: '硕士' },
};

let cachedDisplayTransitionSupport: boolean | undefined;

function canTransitionDisplay(): boolean {
  if (cachedDisplayTransitionSupport !== undefined) return cachedDisplayTransitionSupport;
  if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
    return false;
  }
  const probe = document.createElement('div');
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = 'none';
  cachedDisplayTransitionSupport = getComputedStyle(probe).display === 'block';
  probe.remove();
  return cachedDisplayTransitionSupport;
}

function supportsTopLayerExit(): boolean {
  return Boolean(window.CSS?.supports?.('overlay', 'auto')) && canTransitionDisplay();
}

async function closeTopLayerDialog(dialog: HTMLDialogElement | null): Promise<void> {
  if (!dialog || !dialog.open) return;
  if (!supportsTopLayerExit()) {
    dialog.setAttribute('data-closing', '');
    const animations = dialog.getAnimations({ subtree: true });
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((a) => a.finished)),
        new Promise((r) => setTimeout(r, 400)),
      ]);
    }
    if (!dialog.hasAttribute('data-closing')) return;
    dialog.removeAttribute('data-closing');
  }
  dialog.close();
}

export function SchoolBar({
  lang,
  activePresetId,
  input,
  colleges,
  majors,
  loadingColleges,
  loadingMajors,
  submitting,
  onSelectPreset,
  onStateChange,
  onCollegeChange,
  onDegreeChange,
  onFieldChange,
  onSubmit,
}: SchoolBarProps) {
  const t = UI_TEXT[lang];
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [showExactIncome, setShowExactIncome] = useState(false);

  const selectedCollege = colleges.find((c) => c.unit_id === input.collegeId);
  const availableDegrees: DegreeType[] = selectedCollege?.degrees ?? ['bachelors'];
  const activeAidCount =
    (input.parentContribution > 0 ? 1 : 0) +
    (input.workContribution > 0 ? 1 : 0) +
    (input.externalScholarship > 0 ? 1 : 0) +
    (input.housing === 'off_campus_with_family' ? 1 : 0);

  const activePreset = PRESET_SCENARIOS.find((p) => p.id === activePresetId) ?? null;

  return (
    <section className="school-bar-wrap" aria-label={t.presetsLabel}>
      <div className="preset-row">
        <span className="preset-label">{t.presetsLabel}</span>
        {PRESET_SCENARIOS.map((preset) => {
          const isSelected = activePresetId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              className={`preset-pill${isSelected ? ' active' : ''}`}
              aria-pressed={isSelected}
              onClick={() => onSelectPreset(preset)}
            >
              {lang === 'en' ? preset.title : preset.titleZh}
            </button>
          );
        })}
      </div>

      {activePreset && (
        <p className="preset-story">
          {lang === 'en' ? activePreset.storyLine : activePreset.storyLineZh}
        </p>
      )}

      <form
        className="school-form"
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
      >
        <div className="mini-field">
          <label htmlFor="bar-state">{t.stateLabel}</label>
          <select
            id="bar-state"
            className="select"
            value={input.collegeState}
            onChange={(e) => onStateChange(e.target.value)}
          >
            {US_STATES.map((s) => (
              <option key={s.code} value={s.code}>
                {s.code}
              </option>
            ))}
          </select>
        </div>

        <div className="mini-field">
          <label htmlFor="bar-college">{t.collegeLabel}</label>
          <select
            id="bar-college"
            className="select"
            value={input.collegeId}
            disabled={loadingColleges || colleges.length === 0}
            onChange={(e) => onCollegeChange(e.target.value)}
          >
            {loadingColleges && <option>…</option>}
            {!loadingColleges &&
              colleges.map((c) => (
                <option key={c.unit_id} value={c.unit_id}>
                  {c.name}
                </option>
              ))}
          </select>
        </div>

        <div className="mini-field">
          <label htmlFor="bar-major">{t.majorLabel}</label>
          <select
            id="bar-major"
            className="select"
            value={input.major}
            disabled={loadingMajors || majors.length === 0}
            onChange={(e) => onFieldChange('major', e.target.value)}
          >
            {loadingMajors && <option>…</option>}
            {!loadingMajors &&
              majors.map((m) => (
                <option key={`${m.cip_code}-${m.name}`} value={m.name}>
                  {m.at_school ? '★ ' : ''}
                  {m.name}
                  {m.pay?.amount ? ` (${formatMoney(m.pay.amount)})` : ''}
                </option>
              ))}
          </select>
        </div>

        <button
          type="button"
          className="btn-secondary"
          onClick={() => dialogRef.current?.showModal()}
        >
          <SlidersHorizontal size={14} aria-hidden="true" />
          <span>{t.aidBtn}</span>
          {activeAidCount > 0 && <span className="badge-count tabular">{activeAidCount}</span>}
        </button>

        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting && <Loader2 size={14} className="spin" aria-hidden="true" />}
          <span>{submitting ? t.updatingBtn : t.simulateBtn}</span>
        </button>
      </form>

      <div className="income-row">
        <span className="income-label">{t.incomeLabel}</span>
        {!showExactIncome ? (
          <div className="income-tiers" role="group" aria-label={t.incomeLabel}>
            {INCOME_TIERS.map((tier) => {
              const isSelected = Math.abs(input.familyIncome - tier.amount) < 500;
              return (
                <button
                  key={tier.id}
                  type="button"
                  className={`tier-pill tabular${isSelected ? ' active' : ''}`}
                  aria-pressed={isSelected}
                  onClick={() => {
                    const nextInput = { ...input, familyIncome: tier.amount };
                    onFieldChange('familyIncome', tier.amount);
                    onSubmit(nextInput);
                  }}
                >
                  {lang === 'en' ? tier.en : tier.zh}
                </button>
              );
            })}
            <button
              type="button"
              className="tier-pill subtle"
              onClick={() => setShowExactIncome(true)}
            >
              {t.incomeExactBtn}
            </button>
          </div>
        ) : (
          <div className="income-exact-wrap">
            <label htmlFor="bar-income" className="visually-hidden">
              {t.incomeLabel}
            </label>
            <input
              id="bar-income"
              name="familyIncome"
              type="number"
              className="input tabular income-exact-input"
              min={0}
              step={5000}
              value={input.familyIncome}
              onChange={(e) =>
                onFieldChange('familyIncome', Math.max(0, Number(e.target.value) || 0))
              }
            />
            <button
              type="button"
              className="tier-pill subtle"
              onClick={() => setShowExactIncome(false)}
            >
              {t.incomeTiersBtn}
            </button>
          </div>
        )}
        {input.homeState !== input.collegeState && (
          <button
            type="button"
            className="home-state-chip"
            onClick={() => dialogRef.current?.showModal()}
          >
            {lang === 'en'
              ? `Home: ${input.homeState} (Out-of-state)`
              : `户籍: ${input.homeState}（外州）`}
          </button>
        )}
      </div>

      {(submitting || loadingColleges || loadingMajors) && (
        <div role="progressbar" aria-label={t.updatingBtn} className="bar-loader" />
      )}

      <dialog
        ref={dialogRef}
        className="aid-dialog"
        aria-labelledby="aid-dialog-title"
        onCancel={(e) => {
          e.preventDefault();
          void closeTopLayerDialog(dialogRef.current);
        }}
        onClick={(e) => {
          if (e.target === dialogRef.current) {
            void closeTopLayerDialog(dialogRef.current);
          }
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 10,
          }}
        >
          <div>
            <h2 id="aid-dialog-title" className="section-heading">
              {t.dialogTitle}
            </h2>
            <p className="section-sub">{t.dialogSub}</p>
          </div>
          <button
            type="button"
            className="pill-btn"
            style={{ minBlockSize: 32, padding: '0 8px' }}
            aria-label={t.cancelBtn}
            onClick={() => void closeTopLayerDialog(dialogRef.current)}
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>

        <div className="dialog-grid">
          <div className="mini-field">
            <label htmlFor="dlg-home-state">{t.homeStateLabel}</label>
            <select
              id="dlg-home-state"
              className="select"
              value={input.homeState}
              onChange={(e) => onFieldChange('homeState', e.target.value)}
            >
              {US_STATES.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.code} — {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="mini-field">
            <label htmlFor="dlg-degree">{t.degreeLabel}</label>
            <select
              id="dlg-degree"
              className="select"
              value={input.degreeType}
              onChange={(e) => onDegreeChange(e.target.value as DegreeType)}
            >
              {availableDegrees.map((d) => (
                <option key={d} value={d}>
                  {DEGREE_LABELS[d][lang]}
                </option>
              ))}
            </select>
          </div>

          <div className="mini-field">
            <label htmlFor="dlg-housing">{t.campusHousingLabel}</label>
            <select
              id="dlg-housing"
              className="select"
              value={input.housing}
              onChange={(e) => onFieldChange('housing', e.target.value as HousingOption | '')}
            >
              <option value="">{lang === 'en' ? 'School typical' : '学校默认'}</option>
              <option value="on_campus">{lang === 'en' ? 'On campus' : '住校'}</option>
              <option value="off_campus_with_family">
                {lang === 'en' ? 'With family' : '住家里'}
              </option>
              <option value="off_campus_not_with_family">
                {lang === 'en' ? 'Off campus' : '校外租房'}
              </option>
            </select>
          </div>

          <div className="mini-field">
            <label htmlFor="dlg-parent">{t.parentHelpLabel}</label>
            <input
              id="dlg-parent"
              type="number"
              className="input tabular"
              min={0}
              step={500}
              value={input.parentContribution}
              onChange={(e) =>
                onFieldChange('parentContribution', Math.max(0, Number(e.target.value) || 0))
              }
            />
          </div>

          <div className="mini-field">
            <label htmlFor="dlg-work">{t.campusJobLabel}</label>
            <input
              id="dlg-work"
              type="number"
              className="input tabular"
              min={0}
              step={500}
              value={input.workContribution}
              onChange={(e) =>
                onFieldChange('workContribution', Math.max(0, Number(e.target.value) || 0))
              }
            />
          </div>

          <div className="mini-field">
            <label htmlFor="dlg-schol">{t.extScholarshipLabel}</label>
            <input
              id="dlg-schol"
              type="number"
              className="input tabular"
              min={0}
              step={500}
              value={input.externalScholarship}
              onChange={(e) =>
                onFieldChange('externalScholarship', Math.max(0, Number(e.target.value) || 0))
              }
            />
          </div>
        </div>

        <div className="aid-note">
          <ShieldCheck size={15} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
          <span>{t.aidPreservedNote}</span>
        </div>

        <div className="dialog-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => void closeTopLayerDialog(dialogRef.current)}
          >
            {t.cancelBtn}
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              void closeTopLayerDialog(dialogRef.current);
              onSubmit();
            }}
          >
            {t.applyBtn}
          </button>
        </div>
      </dialog>
    </section>
  );
}
