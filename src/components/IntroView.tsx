import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { PRESET_SCENARIOS, PresetScenario } from '../data/presets';
import { BudgetSimulation, formatMoney } from '../engine/budgetEngine';
import { Lang, UI_TEXT } from '../i18n/translations';
import { PlanResponse } from '../types/gradbuddy';

interface IntroViewProps {
  lang: Lang;
  onToggleLang: () => void;
  onEnterSimulator: (tab?: 'life' | 'compare' | 'traps') => void;
  onPickPresetAndEnter: (preset: PresetScenario) => void;
  dataReady: boolean;
  previewPlan: PlanResponse | null;
  previewSim: BudgetSimulation | null;
}

const CHAPTER_STEPS = {
  en: [
    { num: '01', title: 'The Offer', sub: 'Where we start', tab: null },
    { num: '02', title: 'Your Numbers', sub: 'Run your school', tab: 'life' as const },
    { num: '03', title: 'Between the Lines', sub: 'Compare & reality', tab: 'compare' as const },
    { num: '04', title: 'Eyes Open', sub: 'Decide & talk', tab: 'traps' as const },
  ],
  zh: [
    { num: '01', title: '引入', sub: '录取信之外', tab: null },
    { num: '02', title: '真实计算', sub: '算清你的账', tab: 'life' as const },
    { num: '03', title: '对比与现实', sub: '看见全貌', tab: 'compare' as const },
    { num: '04', title: '清醒出发', sub: '带走方案', tab: 'traps' as const },
  ],
} as const;

const CONTRAST_ITEMS = {
  en: [
    {
      num: '01',
      letter: 'Four years of loan totals',
      reality:
        'What that number feels like on a normal Tuesday morning, once your first paycheck starts paying it back.',
    },
    {
      num: '02',
      letter: 'A 6-month federal grace period',
      reality:
        'Half a year where bills stay quiet, right when most grads sign their very first 12-month apartment lease.',
    },
    {
      num: '03',
      letter: 'A starting salary by major',
      reality:
        'What stays yours after taxes, city rent, and monthly loans, and how long it takes to build a three-month cushion.',
    },
  ],
  zh: [
    {
      num: '01',
      letter: '一纸四年总借款',
      reality:
        '换算成每个普通工作日的早晨，从打卡到几点才算开始为自己赚第一块钱。',
    },
    {
      num: '02',
      letter: '毕业后六个月宽限期',
      reality:
        '账单安静半年的窗口期，刚好也是很多人签下第一份一年租约的时候。',
    },
    {
      num: '03',
      letter: '专业平均起薪',
      reality:
        '扣掉税、房租和月供之后，每周真正属于你的生活费，以及攒够三个月缓冲需要多久。',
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
          {lang === 'en' ? 'CHAPTER 01 / 04 · LIVE GRADBUDDY DATA' : '第 01 / 04 章 · 实时数据'}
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

      <nav
        className="chapter-ribbon"
        aria-label={lang === 'en' ? 'Story chapters' : '阅读章节'}
      >
        {CHAPTER_STEPS[lang].map((step) => {
          const isCurrent = step.tab === null;
          return (
            <button
              key={step.num}
              type="button"
              className={`chapter-step${isCurrent ? ' is-current' : ''}`}
              aria-current={isCurrent ? 'step' : undefined}
              onClick={() => {
                if (step.tab === null) {
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                } else {
                  onEnterSimulator(step.tab);
                }
              }}
            >
              <span className="chapter-num mono">{step.num}</span>
              <span className="chapter-title">{step.title}</span>
              <span className="chapter-sub">{step.sub}</span>
            </button>
          );
        })}
      </nav>

      <main>
        <section className="intro-hero-grid">
          <div className="intro-hero-copy">
            <div className="intro-kicker-row">
              <span className="mono-eyebrow">{t.introKicker}</span>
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
                {lang === 'en' ? 'LIVE PREVIEW · SAMPLE' : '实时预览 · 真实样本'}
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
                {lang === 'en'
                  ? 'Walk through this offer in Chapter 02'
                  : '进入第二章，拆开这份账单'}
              </span>
              <ArrowRight size={13} strokeWidth={1.7} aria-hidden="true" />
            </button>
            <p className="specimen-hint">
              {lang === 'en'
                ? 'You can swap in your own school right away.'
                : '进去后可直接换成你自己的学校。'}
            </p>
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

        <section className="intro-transition-bar" aria-label={lang === 'en' ? 'Next chapter' : '下一章'}>
          <p className="intro-transition-copy">
            {lang === 'en'
              ? 'Every dream deserves clear numbers. Next, put your own school on the table.'
              : '每个梦想都值得被认真算清。下一步，把你自己的学校放进账本里。'}
          </p>
          <button
            type="button"
            className="btn-primary intro-cta-main"
            onClick={() => onEnterSimulator('life')}
          >
            <span>
              {lang === 'en' ? 'Continue to Chapter 02' : '继续进入第二章'}
            </span>
            <ArrowRight size={15} strokeWidth={1.7} aria-hidden="true" />
          </button>
        </section>
      </main>

      <footer className="intro-footnote">
        <span>{t.introFootnote}</span>
        <span className="mono-label">COSMO HACKS 2026 · GRADBUDDY</span>
      </footer>
    </div>
  );
}
