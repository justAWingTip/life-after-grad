import { Lang, UI_TEXT } from '../i18n/translations';

interface HeaderProps {
  lang: Lang;
  onToggleLang: () => void;
  pinnedCount: number;
  onOpenCompare: () => void;
  onBackToIntro: () => void;
}

export function Header({
  lang,
  onToggleLang,
  pinnedCount,
  onOpenCompare,
  onBackToIntro,
}: HeaderProps) {
  const t = UI_TEXT[lang];
  return (
    <header className="masthead">
      <a href="#main-heading" className="skip-link visually-hidden">
        {t.skipToMain}
      </a>
      <button type="button" className="brand-home-btn" onClick={onBackToIntro}>
        <span className="brand-seal" aria-hidden="true" />
        <span className="brand-text-col">
          <h1 id="main-heading" tabIndex={-1} className="wordmark">
            LifeAfterGrad
          </h1>
          <span className="wordmark-sub">{t.brandSubtitle}</span>
        </span>
      </button>

      <nav aria-label={lang === 'en' ? 'Utilities' : '快捷操作'} className="masthead-actions">
        <button type="button" className="nav-link-btn" onClick={onBackToIntro}>
          {t.backToStoryBtn}
        </button>
        <span className="nav-sep" aria-hidden="true">/</span>
        <button type="button" className="nav-link-btn" onClick={onOpenCompare}>
          <span>{t.headerCompareBtn}</span>
          {pinnedCount > 0 && <span className="nav-count tabular">{pinnedCount}</span>}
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
  );
}
