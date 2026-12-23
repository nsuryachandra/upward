---
name: premium-ui-design
description: >
  A domain-agnostic, production-grade UI design system and implementation skill for crafting
  refined, tactile, software-grade interfaces across SaaS products, analytical dashboards,
  interactive tools, mobile/responsive web apps, business platforms, and technical/academic
  applications. Enforces disciplined surface layering, typographic hierarchy, custom tactile
  controls, restrained color systems, purposeful motion choreography, and anti-template craft
  while allowing every product to choose its own palette, fonts, branding, and layout.
---

# Premium UI Design System

Use this skill whenever designing or building a user interface that should feel crafted by an experienced product design and engineering team—calm, tactile, legible, and unmistakably original rather than assembled from a generic component template.

**Core Rule:** Preserve the underlying *craft, hierarchy, surface physics, and restraint* defined here, **never** a single hardcoded brand color, font family, or page layout. Always derive palette, typography, and layout fresh from the target product's domain and audience.

---

## 1. Visual Design Philosophy

1. **Software Craft Over Decoration**
   - Every border, shadow, gradient, and animation must communicate hierarchy, interactivity, or physical depth—never serve as filler.
   - Prefer calm, neutral architectural canvases with **one** deliberate primary brand accent and restrained semantic colors reserved strictly for true status (success, warning, danger).
2. **Tactile Dimensionality ("Soft Industrial Minimalism")**
   - Interfaces feel physically machined when surfaces follow consistent light physics: light arrives from the top (`1px` crisp top inner highlight), elevated controls cast a subtle two-part shadow (tight contact shadow + soft ambient spread), and recessed inputs/tracks sit *inside* the surface rather than floating awkwardly on top.
3. **Calm Workspaces, Expressive Focal Points**
   - Keep analytical views, configuration panels, and data tables quiet and scannable.
   - Concentrate visual drama in the primary workspace centerpiece (e.g., an interactive canvas, hero product stage, live preview, or primary workflow) rather than competing for attention across twenty noisy cards.
4. **Honesty in Data & States**
   - Never display fabricated metrics, placeholder progress bars, or decorative charts before real data exists. Craft intentional empty, loading, stale-config, and error states with the same visual care as populated views.

---

## 2. Adaptive Token Architecture (Domain-Independent)

Before writing components, define semantic CSS custom properties on `:root` tailored to the project's domain. Never hardcode hex values inside components when a semantic token belongs there.

### Token Blueprint

```css
:root {
  /* 1. Canvas & Surfaces (choose Light or Dark polarity for the product) */
  --ui-bg: /* primary neutral canvas (e.g., warm off-white, cool alabaster, or deep slate) */;
  --ui-bg-deep: /* slightly recessed backdrop for contrast */;
  --ui-surface: /* elevated card surface */;
  --ui-surface-subtle: /* muted fill for secondary wells and table headers */;

  /* 2. Typography Ink Scale (4 steps of contrast) */
  --ui-ink: /* primary headings and key metrics (highest contrast) */;
  --ui-ink-soft: /* body copy and labels */;
  --ui-muted: /* secondary descriptions and metadata */;
  --ui-faint: /* micro-labels, units, disabled states */;

  /* 3. Structural Hairlines */
  --ui-line: /* 1px crisp structural border (low opacity ink) */;
  --ui-line-strong: /* dividers, active hover borders */;

  /* 4. Brand Accent (choose ONE primary accent + light tint/deep shade) */
  --ui-accent: /* primary interactive accent */;
  --ui-accent-deep: /* pressed/high-contrast accent text */;
  --ui-accent-soft: /* translucent accent wash for active pills/chips */;

  /* 5. Semantic Status (use strictly for genuine state) */
  --ui-ok: /* positive / active */;
  --ui-warn: /* caution / modified / pending */;
  --ui-danger: /* error / destructive */;

  /* 6. Graduated Geometry & Motion */
  --ui-radius-xl: 24px;
  --ui-radius-lg: 18px;
  --ui-radius-md: 13px;
  --ui-radius-sm: 10px;
  --ui-ease: cubic-bezier(0.22, 1, 0.36, 1);

  /* 7. Two-Layer Elevation Shadows */
  --ui-shadow-1: 0 1px 2px rgba(16, 24, 40, 0.04), 0 10px 28px -18px rgba(16, 24, 40, 0.16);
  --ui-shadow-2: 0 1px 2px rgba(16, 24, 40, 0.04), 0 24px 60px -30px rgba(16, 24, 40, 0.22);
  --ui-shadow-clay:
    inset 0 1px 0 rgba(255, 255, 255, 0.96),
    inset 0 -2px 5px rgba(16, 24, 40, 0.05),
    0 10px 24px -16px rgba(16, 24, 40, 0.18);
  --ui-shadow-glass:
    inset 0 1px 0 rgba(255, 255, 255, 0.9),
    0 22px 48px -24px rgba(16, 24, 40, 0.24);
}
```

### Selecting Palettes & Fonts by Domain
- **Developer / Engineering Tool:** Crisp cool alabaster or graphite canvas, cobalt/emerald/amber accent, geometric Display + crisp Sans + crisp Mono (`Space Grotesk` / `Inter` / `JetBrains Mono`).
- **Fintech / Business Operations:** Warm stone/ivory canvas, deep navy or forest-slate accent, authoritative Display + clean Sans + tabular Mono (`Sora` / `Plus Jakarta Sans` / `IBM Plex Mono`).
- **Healthcare / Scientific / Academic:** Calm paper-white canvas, restrained mineral blue or sage accent, high-readability humanist Sans + serif or clean Display + Mono (`Instrument Sans` / `IBM Plex Mono`).
- **Consumer / Creative / Mobile:** Airy neutral backdrop, vibrant yet controlled single accent, expressive Display + friendly Sans (`Outfit` / `DM Sans`).

**Rule:** Never use more than 2–3 font families total (1 Display, 1 Body Sans, 1 Monospace for numbers/code). Use at least 4 neutral ink levels so hierarchy works even in grayscale.

---

## 3. Five-Tier Surface & Depth System

Instead of giving every block the exact same flat white rounded box, organize depth using five distinct surface roles:

| Tier | Surface Class | Physical Metaphor | Styling Technique | Where to Use |
| --- | --- | --- | --- | --- |
| **1. Canvas** | `body` | Architectural drafting table | Base neutral + two ultra-subtle off-axis radial gradients (5–8% tint, never harsh blobs) | Page background |
| **2. Card** | `.ui-card` | Primary sheet | Subtle top-to-bottom 2% surface gradient + `1px solid var(--ui-line)` + `--ui-shadow-1` + `24px` radius | Main panels, chart containers |
| **3. Clay / Raised** | `.ui-clay` | Machined keycap / badge | Soft diagonal surface gradient (`145deg`), top inner `1px` white sheen, subtle bottom inner shadow | Icon wells, matrix trays, feature tiles |
| **4. Inset / Recessed** | `.ui-inset` | Carved channel | Darker neutral vertical gradient + `inset 0 1px 3px rgba(..., 0.07)` + `1px` border | Segmented control tracks, stepper housings, empty chart wells, progress bars |
| **5. Selective Glass** | `.ui-glass` | Floating HUD / overlay | `rgba(..., 0.76)` + `backdrop-filter: blur(18px) saturate(1.2)` + crisp inner top edge + `--ui-shadow-glass` | Floating nav bar, canvas overlays, playback docks (**never** on every card!) |

### Graduated Corner Radius Rule
Nested elements must have **smaller** radii than their parent so corners look concentric (`R_inner ≈ R_outer - padding`):
- Hero / showcase frame: `24px–28px`
- Standard card: `18px–24px`
- Inner recessed tray / chart empty state: `14px–16px`
- Buttons, fields, segmented tracks: `12px–14px`
- Active segment pill, icon well, small chip: `9px–11px`

---

## 4. Typography Hierarchy & Numerical Precision

1. **Three Functional Voices**
   - **Display Voice (`.font-display`):** Used for hero headlines (`clamp(36px, 5vw, 64px)`), page `h1` (`clamp(28px, 3.6vw, 44px)`), and section `h2`. Tighten letter-spacing (`-0.03em` to `-0.045em`) and line-height (`0.98` to `1.08`).
   - **Interface Sans:** Used for body copy (`12.5px–15px`, `leading-relaxed`), control labels (`11.5px–12.5px`, `font-semibold`), and navigation.
   - **Monospace Numerical Voice (`.font-mono-num`):** Mandatory for **all** KPI numbers, timers, sliders, table cells, matrix entries, and chart axis ticks. Always enable `font-variant-numeric: tabular-nums` so updating numbers never jitter horizontally.
2. **The Kicker + Heading Pair**
   - Anchor sections and cards with a small uppercase tracked **kicker** (`.ui-kicker`: `9.5px–10.5px`, `font-weight: 800`, `letter-spacing: 0.14em–0.16em`, muted or accent ink) directly above a tight Display heading. This creates instant editorial polish without extra borders or badges.
3. **Micro-Typography Restraint**
   - Keep secondary hints (`9.5px–11px`) in `--ui-muted` or `--ui-faint`. Never make every label bold 14px black text.

---

## 5. Layout Composition & Spatial Balance

1. **Break Repetitive Card Grids**
   - Mix **open editorial headers** (no enclosing card), **asymmetric splits** (e.g., `7/5` for canvas + controls, `8/4` for workspace + inspector, `1.25fr / 0.75fr` for storytelling bands), **hairline-separated rows**, and **recessed trays**.
   - Avoid wrapping every element in nested borders. If a group already sits inside a `.ui-card`, separate internal rows with `1px solid var(--ui-line)` hairlines (`border-b last:border-0`) rather than stacking cards inside cards.
2. **Page Header Anatomy**
   - Left: Kicker (`Page · Active Context`) + bold Display `h1` + concise 1–2 line subtitle (`max-w-[620px]`).
   - Right: Context pill (e.g., current item / run length / selector) + **one** clear primary CTA button.
3. **Progressive Disclosure**
   - Keep only the 20% most-used controls permanently visible (e.g., primary sliders, primary preset, primary run button).
   - Tuck secondary parameters (advanced splits, thresholds, custom preset saving, candidate breakdown tables) inside smooth, animated expandable drawers (`AnimatePresence` height transitions) with a clean chevron toggle.
4. **Card Header Pattern**
   - Standardize panel headers cleanly: `[36px Clay Icon Well] + [Kicker + Bold Title] + [Right-aligned Unit/Summary Chip]`.

---

## 6. Navigation & Shell Principles

1. **Floating Top Bar vs. Collapsible Rail**
   - For focused apps (3–5 primary routes), prefer a **floating translucent top bar** (`.ui-nav`: `max-w-[1560px]`, `58px` height, `rounded-[18px]`, subtle top inset highlight, sticky with `12px` top breathing room) over a heavy permanent 240px sidebar that steals horizontal workspace.
   - Use a compact collapsible sidebar only when an app genuinely has 6+ distinct sections or deep hierarchical trees.
2. **Centered Segmented Navigation Pill**
   - House primary route links inside a recessed track (`rgba(..., 0.06)` border + recessed fill). Highlight the active route with a crisp white pill driven by Motion's `layoutId` spring transition so switching pages feels physically continuous.
3. **Quiet Right-Side Status**
   - Show only essential global state: active context chip (with a tiny `"edited"` indicator when state is dirty) + subtle connection/sync dot (`Ready` / `Connecting` / `Offline` with inline retry).

---

## 7. Interactive Controls & Button Craft

1. **Primary CTA Button (`.ui-btn-primary`)**
   - Avoid muddy semi-transparent white borders over saturated fills (which cause dark outer edge halos on rounded corners).
   - Use `border: 0` (or a solid tone-matched border with `background-clip: padding-box`), a subtle top-to-bottom accent gradient (10–15% lightness shift), a crisp `inset 0 1px 0 rgba(255,255,255,0.22)` top sheen, and a soft accent-tinted drop shadow.
   - Add tactile micro-feedback: `-1px` lift on `:hover`, `translateY(1px) scale(0.995)` on `:active`.
2. **Secondary & Dark Utility Buttons**
   - **Ghost (`.ui-btn-ghost`):** Crisp white-to-off-white gradient, `1px solid var(--ui-line)`, shifts border and text toward `--ui-accent` on hover.
   - **Ink / Dark Utility (`.ui-btn-ink`):** Deep charcoal gradient (`#24272e` → `#111318`) with `1px` subtle top sheen for high-contrast secondary actions (e.g., `"Save"` or `"Apply"`).
3. **Custom Tactile Controls**
   - **Progress-Filled Slider (`SoftSlider`):** Compute `--pct` inline so the range track visually fills up to the thumb in `--ui-accent` (or per-item accent), paired with a recessed track shadow and a crisp white-bordered circular thumb.
   - **Recessed `NumberStepper`:** Wrap `[−] [tabular input + unit] [+]` inside a single `.ui-inset` capsule (`rounded-[11px]`, `p-0.5`). Hide native browser number spinners (`-webkit-inner-spin-button { -webkit-appearance: none; }`).
   - **Shared-Layout `SegmentedControl`:** Put options inside a `.ui-inset` track and animate the active white pill with `layoutId` spring physics.
   - **Focus Rings:** Always style `:focus-visible` with `outline: 2px solid var(--ui-accent); outline-offset: 2px;` (and `0 0 0 3px` soft accent halo on inputs).

---

## 8. Iconography & Visual Consistency

- **Single Icon System:** Use one consistent stroke-weight icon set (e.g., `lucide-react` at `1.75–2px` stroke), sized proportionally (`14px` inside buttons/nav, `16px` inside `36px` `.ui-clay` wells).
- **Anchor Icons in Clay Wells:** Place section icons inside `34px–36px` rounded `.ui-clay` tiles rather than dropping oversized bare icons onto cards.
- **Custom Geometric Brand Mark:** Craft a small, crisp SVG emblem (`32×32` viewBox) on a rounded dark tile (`rx="9"`) with an internal `1px` edge stroke and 2–3 purposeful geometric paths reflecting the product's core metaphor. Ensure it remains legible at `16px` favicon size.
- **Zero Emoji Navigation:** Never use emojis in navigation, headers, KPI labels, or status chips.

---

## 9. Chart & Data Visualization Aesthetics

1. **De-Clutter the Grid**
   - Remove vertical gridlines (`vertical={false}`). Use ultra-subtle dashed horizontal gridlines (`rgba(..., 0.07)`, `strokeDasharray="2 6"`).
   - Remove axis lines and tick marks (`axisLine={false}`, `tickLine={false}`).
   - Render tick labels in small monospace (`10.5px`, `--ui-faint`) with explicit units (`"s"`, `"%"`, `"ms"`).
2. **Custom Frosted Tooltips & Minimal Legends**
   - Replace default charting-library tooltips with a custom `.ui-tooltip` (`rounded-[12px]`, frosted white backdrop, `0 18px 40px -18px` shadow, uppercase kicker header, aligned `[color dot + label] [bold tabular value + unit]` rows).
   - Render compact centered dot legends (`6px` circle + `10.5px` label).
3. **Bar & Line Refinement**
   - Round only the top corners of bars (`radius={[5, 5, 0, 0]}`) and cap bar thickness (`maxBarSize={18–22}`) so charts never look blocky.
   - Keep lines smooth (`type="monotone"`, `strokeWidth={2.1}`, `dot={false}`) with crisp white-ringed `activeDot`.
4. **Recessed Empty States**
   - Place unpopulated charts inside a `.ui-inset` well with a quiet clay badge and concise guidance text.

---

## 10. Purposeful Motion & Micro-Interactions

1. **Two Distinct Motion Curves**
   - **Tactile Spring (`{ type: "spring", stiffness: 380, damping: 32, mass: 0.9 }`):** Use for `layoutId` active navigation pills, segmented controls, and proportional timeline bars.
   - **Architectural Ease (`[0.22, 1, 0.36, 1]`):** Use for page transitions (`opacity: 0, y: 10` → `0`), masked headline reveals (`y: "112%"` → `"0%"`), and accordion height animations.
2. **Animated Numerical Transitions**
   - Smoothly interpolate KPI readouts over ~`450ms` using `requestAnimationFrame` with cubic ease-out (`1 - (1 - p)^3`) whenever simulation or filter results update.
3. **High-FPS Canvas / Interactive Visualizations**
   - Cache static background layers (grids, terrain, static geometry) onto an offscreen canvas keyed by `pixelWidth × pixelHeight | zoom`, and redraw only dynamic entities at 60 FPS inside `requestAnimationFrame` decoupled from React state churn.
   - Scale canvases uniformly (`Math.min(...)` / `1:1` aspect) using `devicePixelRatio` capped at `2` for retina sharpness without GPU bloat.
4. **Hero Centerpieces & Reduced Motion**
   - A subtle perspective-tilted showcase (`perspective: 1500px`, `rotateX(13deg) rotateZ(-3deg)`) framed by *un-tilted* floating `.ui-glass` callouts creates striking depth without 3D-library overhead.
   - **Non-Negotiable Accessibility:** Honor `@media (prefers-reduced-motion: reduce)` in CSS and check `window.matchMedia("(prefers-reduced-motion: reduce)").matches` in JS so animated numbers, reveals, and continuous loops disable cleanly when requested.

---

## 11. Responsive & Finishing Polish

- **Fluid Sizing:** Use `clamp()` for display headlines and `h-[min(..., calc(100vh - ...))]` for primary workspaces so desktop viewports (`1366×768`, `1440×900`, `1920×1080`) fit comfortably without awkward scrolling.
- **Refined Scrollbars & Overflow:** Style custom `8px` translucent thumb scrollbars globally; apply `overflow-x-auto` only to dense data tables or wide horizontal equation rows.
- **Interactive Canvas Docks:** Float playback/viewport controls over the bottom edge of visual canvases using dark translucent glass (`.ui-glass--dark`) with high-contrast light icons so the canvas maximizes viewport height.
- **Accessible Semantics:** Never rely on color alone for state—pair status dots with explicit labels (`Ready`, `Moderate`, `S/L`, `R`), and provide `aria-label` / `aria-pressed` / `aria-expanded` on icon and toggle controls.

---

## 12. Anti-Template Quality Checklist (What to Avoid)

Reject any draft that exhibits these generic template habits:
- **Purple/neon gradients & floating ambient blobs** behind generic hero headlines.
- **Identical rounded-card grids** wrapping every stat, paragraph, and form field with uniform heavy drop shadows.
- **Emoji icons** in navigation, headings, or feature bullets.
- **Default unstyled HTML inputs**, native range sliders, or default charting tooltips/gridboxes.
- **Double-bevel / dark-halo button borders** caused by translucent white borders over saturated button fills.
- **Jittering numbers** from missing `tabular-nums` on dynamic counters or timers.
- **Fake analytics / marketing fluff** (fabricated percentages, testimonials, fake client logos, unrequested pricing tables).
- **Color-only indicators** without text labels or accessible contrast.

---

## 13. Pre-Ship Review Workflow

Before finalizing any UI built with this skill, audit every screen against these checks:
1. **Surface Contrast:** Can you distinguish Canvas, Card, Clay, Inset, and Glass roles immediately?
2. **Type Scale:** Are Display, Sans, and Tabular Mono voices distinct and consistently applied?
3. **Density & Disclosure:** Are secondary settings tucked into expandable drawers so the primary task dominates?
4. **Motion Discipline:** Do transitions guide spatial orientation cleanly, and does `prefers-reduced-motion` disable nonessential motion?
5. **Real Data Integrity:** Do empty, loading, error, and populated states all render cleanly from actual application state?
