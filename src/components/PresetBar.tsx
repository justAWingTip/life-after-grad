import { PRESET_SCENARIOS, PresetScenario } from '../data/presets';
import { Lang, UI_TEXT } from '../i18n/translations';

interface PresetBarProps {
  lang: Lang;
  activePresetId: string | null;
  loading: boolean;
  onSelectPreset: (preset: PresetScenario) => void;
}

export function PresetBar({ lang, activePresetId, loading, onSelectPreset }: PresetBarProps) {
  const t = UI_TEXT[lang];
  return (
    <section aria-label={t.presetsLabel} className="preset-section">
      <p className="preset-eyebrow">{t.presetsLabel}</p>
      <div className="preset-grid">
        {PRESET_SCENARIOS.map((preset) => {
          const isSelected = activePresetId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              className={`preset-card${isSelected ? ' selected' : ''}`}
              aria-pressed={isSelected}
              disabled={loading && isSelected}
              onClick={() => onSelectPreset(preset)}
            >
              <span className="preset-badge">
                {lang === 'en' ? preset.badge : preset.badgeZh}
              </span>
              <span className="preset-title">
                {lang === 'en' ? preset.title : preset.titleZh}
              </span>
              <span className="preset-sub">
                {lang === 'en' ? preset.subtitle : preset.subtitleZh}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
