import { ArrowRight, Compass, Globe, Scale } from 'lucide-react';
import { PRESET_SCENARIOS, PresetScenario } from '../data/presets';
import { Lang, UI_TEXT } from '../i18n/translations';

interface IntroViewProps {
  lang: Lang;
  onToggleLang: () => void;
  onEnterSimulator: (tab?: 'life' | 'compare') => void;
  onPickPresetAndEnter: (preset: PresetScenario) => void;
  dataReady: boolean;
}

const CONTRAST_ITEMS = {
  en: [
    {
      letter: '$48,000 in student loans',
      reality:
        'Clocking in at 9:00 AM and working until 11:15 AM every single day just for your lender — before earning $1 for yourself.',
    },
    {
      letter: '6-month federal grace period',
      reality:
        'Signing a 12-month apartment lease because Month 1 feels affordable — then getting hit in Month 7 when loan bills finally wake up.',
    },
    {
      letter: '"Just follow your dream — you\'ll figure it out"',
      reality:
        "Staying in a toxic first job because next month's loan bill won't wait, or asking your parents to cosign your apartment.",
    },
  ],
  zh: [
    {
      letter: '贷款 $48,000',
      reality:
        '每天早上 9 点打卡，白替学贷干到 11 点 15 分，才开始给自己赚第一块钱。',
    },
    {
      letter: '6 个月联邦宽限期',
      reality:
        '前半年误以为租得起好房子签了一年死租约，第 7 个月账单砸下来直接透支。',
    },
    {
      letter: '“先追梦，以后总有办法”',
      reality:
        '遇到折磨人的第一份工作不敢辞，22 岁租房还得求爸妈担保。',
    },
  ],
} as const;

export function IntroView({
  lang,
  onToggleLang,
  onEnterSimulator,
  onPickPresetAndEnter,
  dataReady,
}: IntroViewProps) {
  const t = UI_TEXT[lang];
  const contrasts = CONTRAST_ITEMS[lang];

  return (
    <div className="intro-shell">
      <header className="site-header">
        <div className="brand-group">
          <div className="brand-mark" aria-hidden="true">
            <Compass size={20} />
          </div>
          <span className="brand-title">LifeAfterGrad</span>
        </div>

        <nav aria-label={lang === 'en' ? 'Utilities' : '快捷操作'} className="header-actions">
          <button
            type="button"
            className="pill-btn"
            onClick={() => onEnterSimulator('life')}
          >
            <span>{t.introSkipBtn}</span>
            <ArrowRight size={14} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="pill-btn"
            onClick={onToggleLang}
            aria-label={lang === 'en' ? 'Switch interface to Chinese' : '切换界面为英文'}
          >
            <Globe size={14} aria-hidden="true" />
            <span>{lang === 'en' ? '中文' : 'EN'}</span>
          </button>
        </nav>
      </header>

      <main>
        <section className="intro-hero">
          <div className="intro-kicker-row">
            <span className="intro-kicker">{t.introKicker}</span>
            {dataReady && <span className="intro-ready-pill">{t.introReadyBadge}</span>}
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
              <ArrowRight size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="btn-secondary intro-cta-alt"
              onClick={() => onEnterSimulator('compare')}
            >
              <Scale size={15} aria-hidden="true" />
              <span>{t.introCompareCta}</span>
            </button>
          </div>
        </section>

        <section className="intro-section" aria-label={t.introContrastTitle}>
          <h2 className="intro-section-title">{t.introContrastTitle}</h2>
          <div className="contrast-grid">
            {contrasts.map((item, idx) => (
              <article key={idx} className="contrast-card">
                <div className="contrast-letter-block">
                  <span className="contrast-tag">{t.introContrastLabelA}</span>
                  <p className="contrast-letter">{item.letter}</p>
                </div>
                <div className="contrast-divider" aria-hidden="true" />
                <div className="contrast-reality-block">
                  <span className="contrast-tag alt">{t.introContrastLabelB}</span>
                  <p className="contrast-reality">{item.reality}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="intro-section" aria-label={t.introStartPickTitle}>
          <h2 className="intro-section-title">{t.introStartPickTitle}</h2>
          <div className="entry-stories-grid">
            {PRESET_SCENARIOS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className="entry-story-card"
                onClick={() => onPickPresetAndEnter(preset)}
              >
                <span className="entry-story-badge">
                  {lang === 'en' ? preset.badge : preset.badgeZh}
                </span>
                <strong className="entry-story-line">
                  {lang === 'en' ? preset.storyLine : preset.storyLineZh}
                </strong>
                <span className="entry-story-foot">
                  <span>{lang === 'en' ? preset.subtitle : preset.subtitleZh}</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </span>
              </button>
            ))}
          </div>
        </section>
      </main>

      <footer className="intro-footnote">
        <span>{t.introFootnote}</span>
        <span className="partner-tag">Cosmo Hacks 2026 · GradBuddy Track</span>
      </footer>
    </div>
  );
}
