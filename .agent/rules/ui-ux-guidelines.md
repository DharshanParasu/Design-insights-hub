---
trigger: always_on
---

# UI/UX & Design Language Guidelines (VoltFlow Design System)

All AI agents and developers working on this application MUST strictly follow these UI/UX guidelines to ensure visual consistency, sleek interactions, and high aesthetic quality.

## 1. Dropdown & Selection Controls
- **NEVER use raw HTML `<select>` elements.** Unstyled browser selects trigger OS-native white popups that break the dark/light aesthetic.
- **Always use the shared `ThemedSelect` component** (`import { ThemedSelect } from '../common'`) for single-selection dropdowns.
- **Always use `MultiSelectDropdown`** (`import { MultiSelectDropdown } from '../common'`) for multi-value selection or model binding.
- **NEVER use clusters of toggle button chips** (e.g. `flex flex-wrap gap-2`) when binding models or choosing from lists with more than 3 items. Use dropdowns with search.

## 2. Iconography Standards
- **NEVER use emojis (e.g. ⚙️, 👑, ✏️, 👁️) as UI icons, section labels, or button graphics.**
- **Only use `lucide-react` icons.**
- **Strict Semantic Icon Mappings:**
  - 3D BIM models, files & geometry: **`Box`** (Never `Folder`, `FileCode`, or emojis).
  - Validation, Governance & Compliance: **`ShieldCheck`** or **`Shield`**.
  - Target Guardrails & physical thresholds: **`Gauge`**.
  - Disciplines & layers: **`Layers`**.
  - Milestones, schedules & timelines: **`Calendar`**.
  - Settings & configuration: **`Settings`**.
  - Admin Role: **`Shield`**; Editor Role: **`Pencil`**; Viewer Role: **`Eye`**.

## 3. Layout & Page Navigation
- **NEVER introduce a secondary inner vertical sidebar** beside the global application sidebar (`Sidebar.jsx`).
- **Use top horizontal navigation tabs** with smooth active pill indicators (`0 0 15px ${accentRgba}`) and count badges for multi-section views.
- For compact/mobile screens, provide an integrated dropdown switcher (`ThemedSelect`).
- Top header portal (`#builder-header-portal`): Always use clean breadcrumb paths (`Project / [Name] / [Area]`) and styled action buttons.

## 4. VoltFlow Theme Tokens & Styling
- **Accent Colors**:
  - Dark Mode: Signature Volt Lime (`#ccf655`) with subtle glowing shadow (`0 0 20px rgba(204, 246, 85, 0.25)`).
  - Light Mode: Company Indigo (`#3F32F1`).
- **Buttons**:
  - Primary: `className="btn btn-primary"` with `boxShadow: 0 0 20px ${accentRgba}`.
  - Secondary: `className="btn btn-secondary"`.
- **Card Containers**:
  - Use `bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-2xl p-6 shadow-sm`.
- **Form Inputs**:
  - Use `bg-[var(--color-bg-base)] border border-[var(--color-border)] rounded-xl px-3 py-2 text-xs text-[var(--color-text-base)] outline-none focus:border-[var(--color-primary)]`.
  - Do NOT use unstyled inline underline inputs (`border-b border-transparent`).

## 5. Pre-Completion Review Checklist
Before concluding any UI task:
1. Verify no native `<select>` elements exist in the modified files.
2. Verify no emojis are used in place of icons.
3. Verify the layout looks clean on both 1080p and laptop screens without double sidebars.
4. Verify both Light Mode and Dark Mode render with legible text and proper contrast.
