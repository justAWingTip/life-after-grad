# LifeAfterGrad — Age-22 First-Year Reality Simulator

**Live Demo:** https://justawingtip.github.io/life-after-grad/

Built for **Cosmo Hacks 2026** (Middle/High School Division + GradBuddy Track).

Most college cost calculators stop at total debt. **LifeAfterGrad** turns real tuition, estimated financial aid, projected starting salary, and repayment schedules from the live **GradBuddy Plan API** into a focused, 3-tab simulator of what life at age 22 actually feels like.

## Three Focused Tabs

### 1. Payday Reality
- **Weekly Free Cash** hero figure & equation (`Take-home − Loans − City life`) with an interactive paycheck breakdown bar.
- **9–5 Workday Clock**: translates your loan payment into the exact time each morning you start earning for yourself (e.g. `11:20 AM`).
- **The Friday Night Test**: puts weekly leftover cash in real context (dinner with coworkers, coffees, Ubers, or deficit warning).
- **Landlord Approval Check**: applies real screening rules (**40× Annual** in NYC, **3× Monthly** elsewhere) plus move-in deposit cash needed.
- **Everyday Choices & Hidden Age-22 Deductions**: housing (`With Parents` / `3B1B w/ 2 Roommates` / `Walk-Up Studio`), food (`Sunday Meal Prep` / `$16 Lunch + Weekends` / `Delivery & Coffee`), commute (`Subway / Bus Pass` / `Used Car + Insurance`), **Parents' Health Plan (<26)**, and **4% 401(k) Match**.
- **Year-1 Milestones**: time needed for a `$420` Thanksgiving flight home, move-in deposit, and a 3-month safety net.

### 2. Month-7 Cliff
- **6-Month Federal Grace Period Illusion**: toggle federal grace period ON/OFF to see Months 1–6 breathing room vs. the Month-7 repayment drop.
- **Interactive 12-Month Bank Balance Chart**: hover any month for balance, loan paid, and shock bill details.
- **Repayment Strategy Switcher**: compare GradBuddy's **Recommended**, **Lowest Fixed**, and **Minimum Only** repayment plans.
- **Year-1 Surprise Bills**: toggle broker fee/moving, work laptop, car repair, and dental/urgent care shocks.

### 3. College Math & Compare
- **Live GradBuddy Plan API** integration (`https://plan.gradbuddy.io/v1/colleges`, `/v1/colleges/{id}/majors`, and `POST /v1/plan` with `partner: "lifeaftergrad"`).
- **Two-step external scholarship preservation**: fetches GradBuddy's baseline aid estimate first, then stacks external scholarships on top so default grants are never wiped out.
- **4-Year College Borrowing Breakdown** table and **signed `gradbuddy.io` share links**.
- **Pinned Scenario Comparison** (up to 3 school/city/strategy combos) with automatic **Best Cash Flow** and **Lowest Interest** badges.
- **Bilingual UI**: English (default) / 简体中文 toggle.

## Run Locally

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

## Tech Stack
- **Vite 6 + React 19 + TypeScript 5.8**
- **GradBuddy Plan API** (live, no API key required)
- **Lucide Icons** + custom CSS motion system (supports `prefers-reduced-motion`)

## AI Disclosure
Built with AI coding assistance for UI scaffolding, TypeScript types, animations, and tax/cost-of-living modeling helpers. All tuition, aid estimates, projected salaries, and student-loan plans are fetched live from the GradBuddy Plan API. City rents, taxes, and everyday expenses are modeled estimates for educational use only (not financial advice).
