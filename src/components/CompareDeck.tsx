import { Trash2 } from 'lucide-react';
import { formatMoney } from '../engine/budgetEngine';
import { Lang, UI_TEXT } from '../i18n/translations';

export interface PinnedScenario {
  id: string;
  label: string;
  cityLabel: string;
  repaymentLabel: string;
  borrowed: number;
  totalInterest: number;
  monthlyPayment: number;
  surplusMonthly: number;
  endingBalance12Mo: number;
  debtFreeYear: number;
}

interface CompareDeckProps {
  lang: Lang;
  items: PinnedScenario[];
  onRemove: (id: string) => void;
  onClearAll: () => void;
}

export function CompareDeck({ lang, items, onRemove, onClearAll }: CompareDeckProps) {
  const t = UI_TEXT[lang];

  return (
    <section id="compare-section" className="card compare-section" aria-label={t.compareTitle}>
      <div className="compare-head">
        <div>
          <h2 className="section-heading">{t.compareTitle}</h2>
          <p className="section-sub">{t.compareEmpty}</p>
        </div>
        {items.length > 0 && (
          <button type="button" className="secondary-btn" onClick={onClearAll}>
            <Trash2 size={14} aria-hidden="true" />
            <span>{t.clearAll}</span>
          </button>
        )}
      </div>

      {items.length > 0 && (
        <div className="compare-cards tabular">
          {items.map((item) => {
            const positive = item.surplusMonthly >= 0;
            return (
              <div key={item.id} className="compare-col">
                <div className="compare-col-head">
                  <div>
                    <strong style={{ fontSize: '0.92rem' }}>{item.label}</strong>
                    <div style={{ fontSize: '0.76rem', color: 'var(--muted)' }}>
                      {item.cityLabel} · {item.repaymentLabel}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="pill-btn"
                    style={{ minBlockSize: 30, padding: '0 10px', fontSize: '0.75rem' }}
                    onClick={() => onRemove(item.id)}
                  >
                    {t.remove}
                  </button>
                </div>

                <div className="compare-metrics">
                  <div>
                    <span className="compare-metric-label">{t.kpiSurplus}</span>
                    <span
                      className="compare-metric-val"
                      style={{ color: positive ? 'var(--emerald)' : 'var(--coral)' }}
                    >
                      {formatMoney(item.surplusMonthly, true)}
                    </span>
                  </div>
                  <div>
                    <span className="compare-metric-label">{t.endingCash}</span>
                    <span className="compare-metric-val">
                      {formatMoney(item.endingBalance12Mo)}
                    </span>
                  </div>
                  <div>
                    <span className="compare-metric-label">{t.colBorrowed}</span>
                    <span className="compare-metric-val">{formatMoney(item.borrowed)}</span>
                  </div>
                  <div>
                    <span className="compare-metric-label">{t.interestPaid}</span>
                    <span className="compare-metric-val">{formatMoney(item.totalInterest)}</span>
                  </div>
                  <div>
                    <span className="compare-metric-label">{t.kpiLoan}</span>
                    <span className="compare-metric-val">{formatMoney(item.monthlyPayment)}</span>
                  </div>
                  <div>
                    <span className="compare-metric-label">{t.debtFree}</span>
                    <span className="compare-metric-val">{item.debtFreeYear}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
