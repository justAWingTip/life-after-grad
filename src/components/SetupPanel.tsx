import { useState } from 'react';
import { ChevronDown, ChevronUp, Loader2, ShieldCheck, Sparkles } from 'lucide-react';
import { US_STATES } from '../data/cities';
import { formatMoney } from '../engine/budgetEngine';
import { Lang, UI_TEXT } from '../i18n/translations';
import {
  CollegeSummary,
  DegreeType,
  HousingOption,
  MajorSummary,
  StudentInput,
} from '../types/gradbuddy';

interface SetupPanelProps {
  lang: Lang;
  input: StudentInput;
  colleges: CollegeSummary[];
  majors: MajorSummary[];
  loadingColleges: boolean;
  loadingMajors: boolean;
  submitting: boolean;
  onStateChange: (stateCode: string) => void;
  onCollegeChange: (collegeId: string) => void;
  onDegreeChange: (degree: DegreeType) => void;
  onFieldChange: <K extends keyof StudentInput>(key: K, value: StudentInput[K]) => void;
  onSubmit: () => void;
}

const DEGREE_LABELS: Record<DegreeType, { en: string; zh: string }> = {
  bachelors: { en: "Bachelor's", zh: '本科 (Bachelor)' },
  associates: { en: "Associate's", zh: '副学士 (Associate)' },
  masters: { en: "Master's", zh: '硕士 (Master)' },
};

export function SetupPanel({
  lang,
  input,
  colleges,
  majors,
  loadingColleges,
  loadingMajors,
  submitting,
  onStateChange,
  onCollegeChange,
  onDegreeChange,
  onFieldChange,
  onSubmit,
}: SetupPanelProps) {
  const t = UI_TEXT[lang];
  const [leversOpen, setLeversOpen] = useState(true);

  const selectedCollege = colleges.find((c) => c.unit_id === input.collegeId);
  const availableDegrees: DegreeType[] = selectedCollege?.degrees ?? ['bachelors'];

  return (
    <aside className="card setup-panel" aria-label={t.setupHeading}>
      <h2 className="section-heading">{t.setupHeading}</h2>
      <p className="section-sub">{t.setupSub}</p>

      <form
        className="form-stack"
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
      >
        <div className="field-row">
          <div className="field">
            <label htmlFor="college-state">{t.stateLabel}</label>
            <select
              id="college-state"
              className="select"
              value={input.collegeState}
              onChange={(e) => onStateChange(e.target.value)}
            >
              {US_STATES.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.code} — {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="home-state">{t.homeStateLabel}</label>
            <select
              id="home-state"
              className="select"
              value={input.homeState}
              onChange={(e) => onFieldChange('homeState', e.target.value)}
            >
              {US_STATES.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.code}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="field">
          <label htmlFor="college-select">{t.collegeLabel}</label>
          <select
            id="college-select"
            className="select"
            value={input.collegeId}
            disabled={loadingColleges || colleges.length === 0}
            onChange={(e) => onCollegeChange(e.target.value)}
          >
            {loadingColleges && <option>{t.loadingColleges}</option>}
            {!loadingColleges &&
              colleges.map((c) => (
                <option key={c.unit_id} value={c.unit_id}>
                  {c.name} ({c.sector === 'public' ? 'Public' : 'Private'})
                </option>
              ))}
          </select>
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="degree-select">{t.degreeLabel}</label>
            <select
              id="degree-select"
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

          <div className="field">
            <label htmlFor="campus-housing">{t.campusHousingLabel}</label>
            <select
              id="campus-housing"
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
        </div>

        <div className="field">
          <label htmlFor="major-select">{t.majorLabel}</label>
          <select
            id="major-select"
            className="select"
            value={input.major}
            disabled={loadingMajors || majors.length === 0}
            onChange={(e) => onFieldChange('major', e.target.value)}
          >
            {loadingMajors && <option>{t.loadingMajors}</option>}
            {!loadingMajors &&
              majors.map((m) => {
                const payTxt = m.pay?.amount ? ` · ${formatMoney(m.pay.amount)}/yr` : '';
                const tag = m.at_school ? '★ ' : '';
                return (
                  <option key={`${m.cip_code}-${m.name}`} value={m.name}>
                    {tag}
                    {m.name}
                    {payTxt}
                  </option>
                );
              })}
          </select>
        </div>

        <div className="field">
          <label htmlFor="family-income">
            <span>{t.familyIncomeLabel}</span>
            <span className="field-value-pill tabular">{formatMoney(input.familyIncome)}</span>
          </label>
          <input
            id="family-income"
            type="range"
            className="range-input"
            min={0}
            max={250000}
            step={5000}
            value={Math.min(250000, input.familyIncome)}
            onChange={(e) => onFieldChange('familyIncome', Number(e.target.value))}
          />
          <input
            id="family-income-number"
            name="familyIncome"
            type="number"
            aria-label={t.familyIncomeLabel}
            className="input tabular"
            min={0}
            max={1000000}
            step={1000}
            value={input.familyIncome}
            onChange={(e) => onFieldChange('familyIncome', Math.max(0, Number(e.target.value) || 0))}
          />
        </div>

        <div className="levers-box">
          <button
            type="button"
            className="levers-toggle"
            aria-expanded={leversOpen}
            onClick={() => setLeversOpen((v) => !v)}
          >
            <span>{t.leversHeading}</span>
            {leversOpen ? (
              <ChevronUp size={16} aria-hidden="true" />
            ) : (
              <ChevronDown size={16} aria-hidden="true" />
            )}
          </button>

          {leversOpen && (
            <div className="levers-body">
              <div className="field-row">
                <div className="field">
                  <label htmlFor="parent-contrib">{t.parentHelpLabel}</label>
                  <input
                    id="parent-contrib"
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
                <div className="field">
                  <label htmlFor="work-contrib">{t.campusJobLabel}</label>
                  <input
                    id="work-contrib"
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
              </div>

              <div className="field">
                <label htmlFor="ext-scholarship">{t.extScholarshipLabel}</label>
                <input
                  id="ext-scholarship"
                  type="number"
                  className="input tabular"
                  min={0}
                  step={500}
                  aria-describedby="aid-preserved-hint"
                  value={input.externalScholarship}
                  onChange={(e) =>
                    onFieldChange('externalScholarship', Math.max(0, Number(e.target.value) || 0))
                  }
                />
              </div>

              <div id="aid-preserved-hint" className="aid-note">
                <ShieldCheck size={15} style={{ flexShrink: 0, marginTop: 1 }} aria-hidden="true" />
                <span>{t.aidPreservedNote}</span>
              </div>
            </div>
          )}
        </div>

        <button type="submit" className="primary-btn" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 size={17} className="spin" aria-hidden="true" />
              <span>{t.updatingBtn}</span>
            </>
          ) : (
            <>
              <Sparkles size={17} aria-hidden="true" />
              <span>{t.runBtn}</span>
            </>
          )}
        </button>
      </form>
    </aside>
  );
}
