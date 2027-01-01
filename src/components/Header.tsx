import { Compass, Globe, Layers } from 'lucide-react';
import { Lang, UI_TEXT } from '../i18n/translations';

interface HeaderProps {
  lang: Lang;
  onToggleLang: () => void;
  pinnedCount: number;
  onJumpCompare: () => void;
}

export function Header({ lang, onToggleLang, pinnedCount, onJumpCompare }: HeaderProps) {
  const t = UI_TEXT[lang];
  return (
    <header className="site-header">
      <a href="#main-heading" className="skip-link visually-hidden">
        {t.skipToMain}
      </a>
      <div className="brand-group">
        <div className="brand-mark" aria-hidden="true">
          <Compass size={22} />
        </div>
        <div>
          <h1 id="main-heading" tabIndex={-1} className="brand-title">
            LifeAfterGrad
          </h1>
          <p className="brand-subtitle">{t.brandSubtitle}</p>
        </div>
      </div>

      <nav aria-label={lang === 'en' ? 'Utilities' : '快捷操作'} className="header-actions">
        <button type="button" className="pill-btn" onClick={onJumpCompare}>
          <Layers size={15} aria-hidden="true" />
          <span>{t.compareBtn}</span>
          {pinnedCount > 0 && <span className="badge-count tabular">{pinnedCount}</span>}
        </button>
        <button
          type="button"
          className="pill-btn"
          onClick={onToggleLang}
          aria-label={lang === 'en' ? 'Switch interface to Chinese' : '切换界面为英文'}
        >
          <Globe size={15} aria-hidden="true" />
          <span>{lang === 'en' ? '中文' : 'EN'}</span>
        </button>
      </nav>
    </header>
  );
}
