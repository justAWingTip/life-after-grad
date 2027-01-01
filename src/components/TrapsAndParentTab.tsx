import { useState } from 'react';
import {
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
} from 'lucide-react';
import {
  BudgetSimulation,
  buildParentTalkMessage,
  formatMoney,
  SHOCK_EVENTS,
} from '../engine/budgetEngine';
import { useAnimatedNumber } from '../hooks/useAnimatedNumber';
import { Lang, UI_TEXT } from '../i18n/translations';
import { PlanResponse, RepaymentMode } from '../types/gradbuddy';
import { CashFlowChart } from './CashFlowChart';

interface TrapsAndParentTabProps {
  lang: Lang;
  plan: PlanResponse;
  sim: BudgetSimulation;
  comparePlan: PlanResponse | null;
  compareSim: BudgetSimulation | null;
  useGracePeriod: boolean;
  activeShockIds: string[];
  preservedAidAmount: number;
  usedTwoStepScholarshipFlow: boolean;
  onToggleGracePeriod: () => void;
  onRepaymentModeChange: (mode: RepaymentMode) => void;
  onToggleShock: (shockId: string) => void;
  onApplyQuickFix: () => void;
  onNotify: (msg: string) => void;
}

export function TrapsAndParentTab({
  lang,
  plan,
  sim,
  comparePlan,
  compareSim,
  useGracePeriod,
  activeShockIds,
  preservedAidAmount,
  usedTwoStepScholarshipFlow,
  onToggleGracePeriod,
  onRepaymentModeChange,
  onToggleShock,
  onApplyQuickFix,
  onNotify,
}: TrapsAndParentTabProps) {
  const t = UI_TEXT[lang];
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedTalk, setCopiedTalk] = useState(false);

  const animGrace = useAnimatedNumber(sim.gracePeriodMonthlySurplus, 260);
  const animAfter = useAnimatedNumber(sim.postGraceMonthlySurplus, 260);
  const animDrop = useAnimatedNumber(sim.month7Drop, 260);

  const parentTalkMsg = buildParentTalkMessage(plan, sim, comparePlan, compareSim, lang);
  const collegeYears = plan.headline?.breakdown?.college_years ?? [];
  const showQuickFix =
    sim.comfortTier === 'red' || sim.comfortTier === 'paycheck' || sim.comfortTier === 'tight';

  const modes: Array<{ key: RepaymentMode; label: string }> = [
    { key: 'recommended', label: t.modeRecommended },
    { key: 'lowest_fixed', label: t.modeLowestFixed },
    { key: 'minimum', label: t.modeMinimum },
  ];

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(plan.link.url);
      setCopiedLink(true);
      onNotify(t.copied);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
  };

  const handleCopyTalk = async () => {
    try {
      await navigator.clipboard.writeText(parentTalkMsg);
      setCopiedTalk(true);
      onNotify(t.parentTalkCopied);
      setTimeout(() => setCopiedTalk(false), 2000);
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
  };

  const questions =
    lang === 'en'
      ? [
          'What can our family realistically contribute per year without hurting your retirement?',
          'How much of this aid letter is free grant money vs. loans we have to pay back (or cosign)?',
          'If we compare an in-state public school or commuting, is the higher debt worth it to you?',
        ]
      : [
          '在不影响你们退休和生活底线的前提下，家里每年大概能帮多少？',
          '录取信里的资助，有多少是不用还的助学金，有多少是要还甚至需要父母担保的贷款？',
          '如果对比州内公立或走读方案，多背这笔债对咱们家来说值不值？',
        ];

  return (
    <div className="tab-stack">
      {/* 1. The Month-7 Lease Trap */}
      <section className="sheet" aria-label={t.trapTitle}>
        <div className="section-bar-head">
          <div>
            <h2 className="section-heading">{t.trapTitle}</h2>
            <p className="section-sub">{t.trapSub}</p>
          </div>
          <span className="mono-label">01 / {lang === 'en' ? 'LEASE TRAP' : '租约陷阱'}</span>
        </div>

        <div className="trap-compare tabular">
          <div className="trap-card illusion">
            <span className="mono-label">{t.graceLabel}</span>
            <p className="trap-val">{formatMoney(animGrace, true)}/mo</p>
            <p className="trap-note">{t.graceNote}</p>
          </div>
          <div className="trap-drop-badge mono">
            <span>−{formatMoney(animDrop)}/mo</span>
          </div>
          <div className={`trap-card reality${sim.postGraceMonthlySurplus < 0 ? ' danger' : ''}`}>
            <span className="mono-label">{t.afterCliffLabel}</span>
            <p className="trap-val">{formatMoney(animAfter, true)}/mo</p>
            <p className="trap-note">{t.afterCliffNote}</p>
          </div>
        </div>

        <p className="lease-rule">{t.leaseRuleLine}</p>

        {/* One Bad Month */}
        <div className="shock-block">
          <div className="section-bar-head" style={{ marginBottom: 8 }}>
            <h3 className="section-heading" style={{ fontSize: '1.08rem' }}>
              {t.shocksTitle}
            </h3>
            <span className="mono-label">{lang === 'en' ? 'STRESS TEST' : '压力测试'}</span>
          </div>
          <div className="shock-grid">
            {SHOCK_EVENTS.map((ev) => {
              const active = activeShockIds.includes(ev.id);
              return (
                <button
                  key={ev.id}
                  type="button"
                  className={`shock-chip${active ? ' active' : ''}`}
                  aria-pressed={active}
                  onClick={() => onToggleShock(ev.id)}
                >
                  <span>
                    <strong>
                      M{ev.month} · {lang === 'en' ? ev.label : ev.labelZh}
                    </strong>
                    <span className="shock-meta">
                      {lang === 'en' ? ev.description : ev.descriptionZh}
                    </span>
                  </span>
                  <span className="shock-amt tabular mono">-{formatMoney(ev.amount)}</span>
                </button>
              );
            })}
          </div>
          <p
            className={`shock-verdict tabular${sim.lowestBalance12Mo < 0 ? ' danger' : ' safe'}`}
          >
            {sim.lowestBalance12Mo < 0
              ? lang === 'en'
                ? `Starting with $1,500 at graduation, those bills push your bank balance down to ${formatMoney(
                    sim.lowestBalance12Mo
                  )} — you'd end up putting ${formatMoney(
                    Math.abs(sim.lowestBalance12Mo)
                  )} on a credit card.`
                : `假设毕业时手头有 $1,500，叠加这些突发账单后最低会跌到 ${formatMoney(
                    sim.lowestBalance12Mo
                  )}——意味着你至少得刷 ${formatMoney(Math.abs(sim.lowestBalance12Mo))} 信用卡硬扛。`
              : lang === 'en'
                ? `Starting with $1,500 at graduation, your lowest point stays positive at ${formatMoney(
                    sim.lowestBalance12Mo
                  )} — you survive Year 1 without credit card debt.`
                : `假设毕业时手头有 $1,500，最低水位也能稳住 ${formatMoney(
                    sim.lowestBalance12Mo
                  )}——第一年不用靠刷卡救命。`}
          </p>
        </div>

        {/* Collapsible Chart + Repayment Plan */}
        <details className="math-drawer">
          <summary className="math-drawer-summary">
            <span>{t.chartDrawerLabel}</span>
            <ChevronDown size={15} strokeWidth={1.6} className="drawer-chevron" aria-hidden="true" />
          </summary>

          <div className="math-drawer-body">
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <strong style={{ fontSize: '0.88rem' }}>{t.repaymentTitle}</strong>
              <button
                type="button"
                className={`toggle-tile${useGracePeriod ? ' active' : ''}`}
                style={{ padding: '6px 11px' }}
                aria-pressed={useGracePeriod}
                onClick={onToggleGracePeriod}
              >
                <span className="toggle-title" style={{ fontSize: '0.78rem' }}>
                  {t.cliffToggle}
                </span>
                <span className="switch-track" aria-hidden="true">
                  <span className="switch-thumb" />
                </span>
              </button>
            </div>

            <div className="mode-grid tabular">
              {modes.map(({ key, label }) => {
                const opt = sim.repaymentOptions[key];
                const isSelected = sim.selectedRepayment.mode === key;
                return (
                  <button
                    key={key}
                    type="button"
                    className={`mode-card${isSelected ? ' active' : ''}`}
                    disabled={!opt.available}
                    aria-pressed={isSelected}
                    onClick={() => onRepaymentModeChange(key)}
                  >
                    <span className="mode-name">{label}</span>
                    <span className="mode-payment">
                      {opt.available ? `${formatMoney(opt.monthlyPayment)}/mo` : '—'}
                    </span>
                    {opt.available && (
                      <>
                        <span className="mode-detail">
                          {t.totalCost}: {formatMoney(opt.totalCost)} · {opt.payoffMonths}{' '}
                          {t.monthsUnit}
                        </span>
                        <span className="mode-detail">
                          {t.debtFree} {opt.debtFreeYear}
                        </span>
                        {opt.interestSavedVsMinimum > 100 && (
                          <span className="mode-save">
                            {t.savesLabel} {formatMoney(opt.interestSavedVsMinimum)}
                          </span>
                        )}
                      </>
                    )}
                  </button>
                );
              })}
            </div>

            <CashFlowChart lang={lang} sim={sim} useGracePeriod={useGracePeriod} />
          </div>
        </details>
      </section>

      {/* 2. The Parent Talk — Editorial Memo Sheet */}
      <section className="sheet" aria-label={t.parentTalkTitle}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 12,
          }}
        >
          <div style={{ maxWidth: 620 }}>
            <span className="mono-label">02 / {lang === 'en' ? 'THE CONVERSATION' : '家庭沟通'}</span>
            <h2 className="section-heading" style={{ marginTop: 4 }}>
              {t.parentTalkTitle}
            </h2>
            <p className="section-sub">{t.parentTalkSub}</p>
          </div>
          <button type="button" className="btn-primary" onClick={() => void handleCopyTalk()}>
            {copiedTalk ? <Check size={14} strokeWidth={1.7} aria-hidden="true" /> : <Copy size={14} strokeWidth={1.6} aria-hidden="true" />}
            <span>{copiedTalk ? t.parentTalkCopied : t.parentTalkCopyBtn}</span>
          </button>
        </div>

        <div className="memo-frame">
          <div className="memo-head mono">
            <span>{lang === 'en' ? 'MEMO · BEFORE MAY 1' : '备忘 · 5 月 1 日前'}</span>
            <span>{plan.context.college_name}</span>
          </div>
          <pre className="parent-talk-box">{parentTalkMsg}</pre>
        </div>

        <div className="talk-questions">
          <span className="mono-label">{t.parentTalkQuestionsTitle}</span>
          <ul>
            {questions.map((q, i) => (
              <li key={i}>{q}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* 3. Official 4-Year Receipt & GradBuddy Plan */}
      <section className="sheet" aria-label={t.advisorTitle}>
        <div className="section-bar-head">
          <div>
            <span className="mono-label">03 / {lang === 'en' ? 'OFFICIAL RECEIPT' : '官方底账'}</span>
            <h2 className="section-heading" style={{ marginTop: 4 }}>
              {t.advisorTitle}
            </h2>
          </div>
          <span className="mono-label">GRADBUDDY API</span>
        </div>

        <p style={{ margin: '12px 0 4px', fontWeight: 600 }}>{plan.explanation.title}</p>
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
            className="btn-primary"
            style={{ marginTop: 14 }}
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
              className="btn-primary"
            >
              <span>{t.openGradBuddy}</span>
              <ExternalLink size={13} strokeWidth={1.7} aria-hidden="true" />
            </a>
            <button type="button" className="btn-secondary" onClick={() => void handleCopyLink()}>
              {copiedLink ? <Check size={13} strokeWidth={1.7} aria-hidden="true" /> : <Copy size={13} strokeWidth={1.6} aria-hidden="true" />}
              <span>{copiedLink ? t.copied : t.copyLink}</span>
            </button>
          </div>
          <span className="mono-label">PARTNER: LIFEAFTERGRAD</span>
        </div>
      </section>
    </div>
  );
}
