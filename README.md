# LifeAfterGrad — Age-22 First-Year Reality Simulator

Built for **Cosmo Hacks 2026** (Middle/High School Division + GradBuddy Track).

## What It Does
Most college cost calculators stop at total debt. **LifeAfterGrad** turns real tuition, estimated financial aid, projected starting salary, and student-loan repayment schedules from the live **GradBuddy Plan API** into a tangible, interactive **first-year post-graduation budget simulator**:

- **Live GradBuddy Plan API integration** (`https://plan.gradbuddy.io/v1/colleges`, `/v1/colleges/{id}/majors`, `POST /v1/plan` with `partner: "lifeaftergrad"`).
- **Two-step external scholarship preservation**: follows GradBuddy's documented rule so adding an external scholarship stacks on top of estimated aid instead of wiping it out.
- **Gamified Age-22 city & lifestyle simulator**: pick from 10 US metro areas, toggle housing, food, commute, and social tiers, plus real-life Year-1 shock bills (security deposit, laptop setup, car repair, urgent care) and watch the 12-month bank balance chart update instantly.
- **Repayment strategy switcher**: compare GradBuddy's Recommended, Lowest Fixed, and Minimum-Only repayment plans side-by-side.
- **Scenario comparison & official GradBuddy signed share links**: pin up to 3 school/city/strategy combos and open any plan directly on GradBuddy.
- **Bilingual UI toggle**: English (default) / 简体中文.

## Run Locally

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

## AI Disclosure
Built with AI coding assistance for scaffolding UI components, TypeScript types, and tax/living-cost modeling helpers. All college costs, aid estimates, starting salaries, and loan plans come live from the GradBuddy Plan API. City living costs and tax estimates are modeled for educational simulation only (not financial advice).
