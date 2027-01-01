import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { PRESET_SCENARIOS, PresetScenario } from '../data/presets';
import { BudgetSimulation, formatMoney } from '../engine/budgetEngine';
import { Lang, UI_TEXT } from '../i18n/translations';
import { PlanResponse } from '../types/gradbuddy';

interface IntroViewProps {
  lang: Lang;
  onToggleLang: () => void;
  onEnterSimulator: (tab?: 'life' | 'compare') => void;
  onPickPresetAndEnter: (preset: PresetScenario) => void;
  dataReady: boolean;
  previewPlan: PlanResponse | null;
  previewSim: BudgetSimulation | null;
}

const CONTRAST_ITEMS = {
  en: [
    {
      num: '01',
      letter: '$48,000 in student loans',
      reality:
        'Clocking in at 9:00 AM and working until 11:15 AM every single day just for your lender — before earning $1 for yourself.',
    },
    {
      num: '02',
      letter: '6-month federal grace period',
      reality:
        'Signing a 12-month apartment lease because Month 1 feels affordable — then getting hit in Month 7 when loan bills finally wake up.',
    },
    {
      num: '03',
      letter: '"Just follow your dream — you\'ll figure it out"',
      reality:
        "Staying in a toxic first job because next month's loan bill won't wait, or asking your parents to cosign your apartment.",
    },
  ],
  zh: [
    {
      num: '01',
      letter: '贷款 $48,000',
      reality:
        '每天早上 9 点打卡，白替学贷干到 11 点 15 分，才开始给自己赚第一块钱。',
    },
    {
      num: '02',
      letter: '6 个月联邦宽限期',
      reality:
        '前半年误以为租得起好房子签了一年死租约，第 7 个月账单砸下来直接透支。',
    },
    {
      num: '03',
      letter: '“先追梦，以后总有办法”',
      reality:
        '遇到折磨人的第一份工作不敢辞，22 岁租房还得求爸妈担保。',
    },
  ],
} as const;

const ENTRY_INDEX = ['A', 'B', 'C'] as const;

export function IntroView({
  lang,
  onToggleLang,
  onEnterSimulator,
  onPickPresetAndEnter,
  dataReady,
  previewPlan,
  previewSim,
}: IntroViewProps) {
  const t = UI_TEXT[lang];
  const contrasts = CONTRAST_ITEMS[lang];

  return (
    <div className="intro-shell">
      <header className="masthead intro-masthead">
        <div className="brand-group">
          <span className="brand-seal" aria-hidden="true" />
          <span className="wordmark">LifeAfterGrad</span>
        </div>

        <span className="masthead-meta mono">
          {lang === 'en' ? 'MAY 1 REALITY CHECK · LIVE DATA' : '5 月 1 日前 · 实时数据测算'}
        </span>

        <nav aria-label={lang === 'en' ? 'Utilities' : '快捷操作'} className="masthead-actions">
          <button
            type="button"
            className="nav-link-btn"
            onClick={() => onEnterSimulator('life')}
          >
            <span>{t.introSkipBtn}</span>
            <ArrowUpRight size={14} strokeWidth={1.6} aria-hidden="true" />
          </button>
          <span className="nav-sep" aria-hidden="true">/</span>
          <button
            type="button"
            className="nav-link-btn mono"
            onClick={onToggleLang}
            aria-label={lang === 'en' ? 'Switch interface to Chinese' : '切换界面为英文'}
          >
            {lang === 'en' ? '中文' : 'EN'}
          </button>
        </nav>
      </header>

      <main>
        <section className="intro-hero-grid">
          <div className="intro-hero-copy">
            <div className="intro-kicker-row">
              <span className="mono-eyebrow">00 / {t.introKicker}</span>
            </div>

            <h1 className="intro-title">{t.introTitle}</h1>
            <p className="intro-lead">{t.introLead}</p>

            <div className="intro-cta-row">
              <button
                type="button"
                className="btn-primary intro-cta-main"
                onClick={() => onEnterSimulator('life')}
              >
                <span>{t.introPrimaryCta}</span>
                <ArrowRight size={15} strokeWidth={1.7} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="btn-secondary intro-cta-alt"
                onClick={() => onEnterSimulator('compare')}
              >
                {t.introCompareCta}
              </button>
            </div>
          </div>

          <aside className="specimen-card" aria-label="Live sample offer">
            <div className="specimen-head">
              <span className="mono-label">
                {lang === 'en' ? 'LIVE SPECIMEN' : '实时样本'}
              </span>
              <span className={`specimen-status${dataReady ? ' ready' : ''}`}>
                <span className="status-dot" aria-hidden="true" />
                <span>{dataReady ? (lang === 'en' ? 'READY' : '已就绪') : (lang === 'en' ? 'SYNCING' : '同步中')}</span>
              </span>
            </div>

            <div className="specimen-subject">
              <strong>
                {previewPlan?.context.college_name ?? 'New York University'}
              </strong>
              <span>
                {previewPlan
                  ? [previewPlan.person.major, previewPlan.defaults?.college?.state].filter(Boolean).join(' · ')
                  : 'Economics · NY'}
              </span>
            </div>

            <dl className="specimen-metrics tabular">
              <div className="specimen-row">
                <dt>{lang === 'en' ? '4-YR BORROWED' : '4 年总借款'}</dt>
                <dd>
                  {previewSim
                    ? formatMoney(previewSim.selectedRepayment.totalBorrowed)
                    : '—'}
                </dd>
              </div>
              <div className="specimen-row">
                <dt>{lang === 'en' ? 'EARN FOR YOU AT' : '开始为自己赚'}</dt>
                <dd className="accent-ink">
                  {previewSim ? previewSim.ownPaycheckTime : '—'}
                </dd>
              </div>
              <div className="specimen-row">
                <dt>{lang === 'en' ? 'WEEKLY FREE CASH' : '每周自由钱'}</dt>
                <dd>
                  {previewSim
                    ? `${formatMoney(previewSim.weeklyFreeCash, true)}/wk`
                    : '—'}
                </dd>
              </div>
              <div className="specimen-row">
                <dt>{lang === 'en' ? '3-MO QUIT FUND' : '3 个月辞职底气'}</dt>
                <dd>
                  {previewSim
                    ? previewSim.milestones.safetyNetMonths === null
                      ? lang === 'en'
                        ? 'Deficit'
                        : '赤字'
                      : `${previewSim.milestones.safetyNetMonths} ${t.monthsUnit}`
                    : '—'}
                </dd>
              </div>
            </dl>

            <button
              type="button"
              className="specimen-foot-btn"
              onClick={() => onEnterSimulator('life')}
            >
              <span>
                {lang === 'en' ? 'Inspect full offer breakdown' : '展开完整 22 岁账单'}
              </span>
              <ArrowRight size={13} strokeWidth={1.7} aria-hidden="true" />
            </button>
          </aside>
        </section>

        <section className="intro-section" aria-label={t.introContrastTitle}>
          <div className="section-bar-head">
            <h2 className="intro-section-title">{t.introContrastTitle}</h2>
            <span className="mono-label">01 — 03</span>
          </div>
          <div className="contrast-ledger">
            {contrasts.map((item) => (
              <article key={item.num} className="contrast-col">
                <span className="mono-index">{item.num}</span>
                <div className="contrast-letter-block">
                  <span className="contrast-tag">{t.introContrastLabelA}</span>
                  <p className="contrast-letter">{item.letter}</p>
                </div>
                <div className="contrast-reality-block">
                  <span className="contrast-tag alt">{t.introContrastLabelB}</span>
                  <p className="contrast-reality">{item.reality}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="intro-section" aria-label={t.introStartPickTitle}>
          <div className="section-bar-head">
            <h2 className="intro-section-title">{t.introStartPickTitle}</h2>
            <span className="mono-label">{lang === 'en' ? 'INDEX A — C' : '案例 A — C'}</span>
          </div>
          <div className="entry-index-list">
            {PRESET_SCENARIOS.map((preset, idx) => (
              <button
                key={preset.id}
                type="button"
                className="entry-index-row"
                onClick={() => onPickPresetAndEnter(preset)}
              >
                <span className="entry-index-key mono">{ENTRY_INDEX[idx] ?? idx + 1}</span>
                <span className="entry-index-badge">
                  {lang === 'en' ? preset.badge : preset.badgeZh}
                </span>
                <span className="entry-index-story">
                  {lang === 'en' ? preset.storyLine : preset.storyLineZh}
                </span>
                <span className="entry-index-meta">
                  <span>{lang === 'en' ? preset.subtitle : preset.subtitleZh}</span>
                  <ArrowRight size={15} strokeWidth={1.6} className="entry-arrow" aria-hidden="true" />
                </span>
              </button>
            ))}
          </div>
        </section>
      </main>

      <footer className="intro-footnote">
        <span>{t.introFootnote}</span>
        <span className="mono-label">COSMO HACKS 2026 · GRADBUDDY</span>
      </footer>
    </div>
  );
}
