# LifeAfterGrad — What Does Age 22 Actually Feel Like?

**Live Demo:** https://justawingtip.github.io/life-after-grad/

Built for **Cosmo Hacks 2026** (Middle/High School Division + GradBuddy Track).

*Everyone asks where you're going. Nobody asks what 22 will actually feel like.*

Most college cost calculators dump spreadsheets and total loan debt on 17-year-olds who don't even know what their parents make pre-tax. **LifeAfterGrad** starts with a plain-English context page explaining *why this matters before May 1*, then hands students into an interactive simulator powered by live tuition, grants, salaries, and student-loan plans from the **GradBuddy Plan API**.

## Context-First Flow

### Intro Story Page (Before the Numbers)
- Immediately tells a first-time visitor what the site is saying — no guessing, no cold form wall.
- Three *"The letter says vs. Age 22 feels like"* contrasts set real emotional stakes in seconds.
- Three senior dilemma entry cards jump directly into the matching live scenario, while GradBuddy API data pre-warms silently in the background.

## Three Acts Built for Real Seniors

### 1. Your Age-22 Life
- **Rough-guess family income tiers** (`Not sure (~$70k)`, `Tight`, `Middle`, `Comfortable`) with an optional `Exact $` toggle — no accounting quiz up front.
- **Age-22 Verdict Hero** centered on the **4 questions that actually matter**:
  1. *Can you move out?* (NYC 40× annual / 3× monthly landlord rule + move-in cash needed)
  2. *When do you earn for YOU?* (9–5 workday clock showing when loans stop eating your morning)
  3. *The Friday night test* (real weekly breathing room + Thanksgiving flight cost in days)
  4. *Can you quit a toxic first job?* (walk-away power based on building a 3-month quit fund)
- **Collapsible paycheck math drawer**: keeps the full take-home equation and interactive paycheck breakdown bar one click away without burying the human story.
- **You're Still 18 — 4 Flip Switches**: toggle commuting from home, an 8 hr/wk campus job, 1 external scholarship (preserving baseline aid via GradBuddy's two-step flow), or summer/family help to watch your morning clock and debt shrink live.

### 2. Dream vs. Reality
- **Instant side-by-side face-off** (no pinning required): automatically pulls a real in-state public alternative straight from the live GradBuddy API and compares both offers across lease approval, morning clock, weekly cash, quit cushion, borrowed total, and debt-free age.
- **Honest May 1 tradeoff headline** showing what the dream school costs in real daily freedom.
- **One-click switch** to adopt the alternative as your main plan, plus a **saved shortlist** (up to 3 offers).

### 3. Traps & Parent Talk
- **The Month-7 Lease Trap**: plain-English side-by-side view of the 6-month federal grace period illusion vs. the Month-7 bill — plus a Year-1 *"One Bad Month"* stress test that warns you when surprise bills push you onto a credit card.
- **Collapsible 12-Month Bank Balance Chart & Repayment Strategies**: compare `Pay Less Interest`, `Lower Monthly Bill`, and `Smallest Bill, Most Interest`.
- **The Parent Talk**: a calm, numbers-backed message (with 3 ice-breaker questions) you can copy and text your parents before May 1.
- **Official 4-Year Receipt**: full GradBuddy borrowing table, two-step aid preservation readout, and signed `gradbuddy.io` share link (`partner: "lifeaftergrad"`).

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
- **Bilingual UI**: English (default) / 简体中文

## AI Disclosure
Built with AI coding assistance for UI scaffolding, TypeScript types, copy framing, and tax/cost-of-living modeling helpers. All tuition, aid estimates, projected salaries, and student-loan plans are fetched live from the GradBuddy Plan API. City rents, taxes, and everyday expenses are modeled estimates for educational use only (not financial advice).
