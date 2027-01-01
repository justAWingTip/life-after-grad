import { useState } from 'react';
import { Award, Check, Copy, ExternalLink, Lightbulb, Trash2 } from 'lucide-react';
import { BudgetSimulation, formatMoney } from '../engine/budgetEngine';
import { Lang, UI_TEXT } from '../i18n/translations';
import { PlanResponse } from '../types/gradbuddy';

export interface PinnedScenario {
  id: string;
  label: string;
  cityLabel: string;
  repaymentLabel: string;
  weeklyFreeCash: number;
  ownPaycheckTime: string;
  landlordStatus: string;
  borrowed: number;
  totalInterest: number;
  debtFreeYear: number;
}

interface CollegeMathTabProps {
  lang: Lang;
  plan: PlanResponse;
  sim: BudgetSimulation;
  preservedAidAmount: number;
  usedTwoStepScholarshipFlow: boolean;
  pinned: PinnedScenario[];
  onApplyQuickFix: () => void;
  onRemovePin: (id: string) => void;
  onClearPins: () => void;
}

export function CollegeMathTab({
  lang,
  plan,
  sim,
  preservedAidAmount,
  usedTwoStepScholarshipFlow,
  pinned,
  onApplyQuickFix,
  onRemovePin,
  onClearPins,
}: CollegeMathTabProps) {
  const t = UI_TEXT[lang];
  const [copied, setCopied] = useState(false);

  const collegeYears = plan.headline?.breakdown?.college_years ?? [];
  const showQuickFix =
    sim.comfortTier === 'red' || sim.comfortTier === 'paycheck' || sim.comfortTier === 'tight';

  const bestCash = pinned.length >= 2 ? Math.max(...pinned.map((p) => p.weeklyFreeCash)) : null;
  const lowestInterest = pinned.length >= 2 ? Math.min(...pinned.map((p) => p.totalInterest)) : null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(plan.link.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
  };

  return (
    <div className="tab-stack">
      <section className="card" aria-label={t.advisorTitle}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Lightbulb size={18} color="#d96b43" aria-hidden="true" />
          <h2 className="section-heading">{t.advisorTitle}</h2>
        </div>
        <p style={{ margin: '10px 0 4px', fontWeight: 600 }}>{plan.explanation.title}</p>
        <p className="section-sub">{plan.explanation.lead}</p>

        <ul className="advisor-list">
          {plan.explanation.details.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
          {usedTwoStepScholarshipFlow && (
            <li>
              {lang === 'en'
                ? `Preserved ${formatMoney(preservedAidAmount)}/yr estimated aid while stacking your external scholarship.`
                : `已保留 ${formatMoney(preservedAidAmount)}/年预估助学金，并叠加外部奖学金。`}
            </li>
          )}
        </ul>

        {showQuickFix && (
          <button
            type="button"
            className="btn-secondary solid"
            style={{ marginTop: 12 }}
            onClick={onApplyQuickFix}
          >
            {t.applyFixBtn}
          </button>
        )}

        {collegeYears.length > 0 && (
          <div className="table-scroll">
            <table className="data-table tabular">
              <caption>{t.borrowingTitle}</caption>
              <thead>
                <tr>
                  <th scope="col">{t.colYear}</th>
                  <th scope="col">{t.colCost}</th>
                  <th scope="col">{t.colGrants}</th>
                  <th scope="col">{t.colFamilyWork}</th>
                  <th scope="col">{t.colBorrowed}</th>
                </tr>
              </thead>
              <tbody>
                {collegeYears.map((yr, idx) => (
                  <tr key={idx}>
                    <th scope="row">{lang === 'en' ? `Year ${idx + 1}` : `第 ${idx + 1} 年`}</th>
                    <td>{formatMoney(yr.cost)}</td>
                    <td style={{ color: 'var(--emerald)' }}>-{formatMoney(yr.grants)}</td>
                    <td>-{formatMoney(yr.family + yr.work + yr.parents)}</td>
                    <td>
                      <strong>{formatMoney(yr.borrowed)}</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="gradbuddy-bar">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <a
              href={plan.link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary solid"
            >
              <span>{t.openGradBuddy}</span>
              <ExternalLink size={14} aria-hidden="true" />
            </a>
            <button type="button" className="btn-secondary" onClick={handleCopy}>
              {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
              <span>{copied ? t.copied : t.copyLink}</span>
            </button>
          </div>
          <span className="partner-tag">partner: lifeaftergrad</span>
        </div>
      </section>

      <section className="card" aria-label={t.compareTitle}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <div>
            <h2 className="section-heading">{t.compareTitle}</h2>
            <p className="section-sub">{t.compareEmpty}</p>
          </div>
          {pinned.length > 0 && (
            <button type="button" className="btn-secondary" onClick={onClearPins}>
              <Trash2 size={14} aria-hidden="true" />
              <span>{t.clearAll}</span>
            </button>
          )}
        </div>

        {pinned.length > 0 && (
          <div className="compare-grid tabular">
            {pinned.map((item) => {
              const isBestCash = bestCash !== null && item.weeklyFreeCash === bestCash;
              const isLowestInt = lowestInterest !== null && item.totalInterest === lowestInterest;
              return (
                <div key={item.id} className="compare-col">
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'flex-start' }}>
                    <div>
                      <strong style={{ fontSize: '0.9rem' }}>{item.label}</strong>
                      <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>
                        {item.cityLabel} · {item.repaymentLabel}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="pill-btn"
                      style={{ minBlockSize: 28, padding: '0 9px', fontSize: '0.73rem' }}
                      onClick={() => onRemovePin(item.id)}
                    >
                      {t.remove}
                    </button>
                  </div>

                  {(isBestCash || isLowestInt) && (
                    <div className="winner-row">
                      {isBestCash && (
                        <span className="winner-badge">
                          <Award size={11} aria-hidden="true" />
                          <span>{lang === 'en' ? 'Best Cash Flow' : '最优现金流'}</span>
                        </span>
                      )}
                      {isLowestInt && (
                        <span className="winner-badge">
                          <Award size={11} aria-hidden="true" />
                          <span>{lang === 'en' ? 'Lowest Interest' : '最低利息'}</span>
                        </span>
                      )}
                    </div>
                  )}

                  <div className="compare-metrics">
                    <div>
                      <span className="compare-metric-label">{lang === 'en' ? 'Weekly Free' : '每周自由钱'}</span>
                      <span
                        className="compare-metric-val"
                        style={{ color: item.weeklyFreeCash >= 0 ? 'var(--emerald)' : 'var(--coral)' }}
                      >
                        {formatMoney(item.weeklyFreeCash, true)}/wk
                      </span>
                    </div>
                    <div>
                      <span className="compare-metric-label">{lang === 'en' ? 'Work-for-Loan Until' : '替学贷打工到'}</span>
                      <span className="compare-metric-val">{item.ownPaycheckTime}</span>
                    </div>
                    <div>
                      <span className="compare-metric-label">{lang === 'en' ? 'Landlord Rule' : '房东审核'}</span>
                      <span className="compare-metric-val">{item.landlordStatus}</span>
                    </div>
                    <div>
                      <span className="compare-metric-label">{t.colBorrowed}</span>
                      <span className="compare-metric-val">{formatMoney(item.borrowed)}</span>
                    </div>
                    <div>
                      <span className="compare-metric-label">{lang === 'en' ? 'Interest' : '总利息'}</span>
                      <span className="compare-metric-val">{formatMoney(item.totalInterest)}</span>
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
    </div>
  );
}
