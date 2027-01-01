import { BookOpenText, Compass, Globe, Scale } from 'lucide-react';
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
    <header className="site-header">
      <a href="#main-heading" className="skip-link visually-hidden">
        {t.skipToMain}
      </a>
      <button type="button" className="brand-home-btn" onClick={onBackToIntro}>
        <span className="brand-mark" aria-hidden="true">
          <Compass size={20} />
        </span>
        <span className="brand-text-col">
          <h1 id="main-heading" tabIndex={-1} className="brand-title">
            LifeAfterGrad
          </h1>
          <span className="brand-subtitle">{t.brandSubtitle}</span>
        </span>
      </button>

      <nav aria-label={lang === 'en' ? 'Utilities' : '快捷操作'} className="header-actions">
        <button type="button" className="pill-btn" onClick={onBackToIntro}>
          <BookOpenText size={14} aria-hidden="true" />
          <span>{t.backToStoryBtn}</span>
        </button>
        <button type="button" className="pill-btn" onClick={onOpenCompare}>
          <Scale size={14} aria-hidden="true" />
          <span>{t.headerCompareBtn}</span>
          {pinnedCount > 0 && <span className="badge-count tabular">{pinnedCount}</span>}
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
  );
}
