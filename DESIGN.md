---
name: Toan Thay Chuc - AppQuanlyHS
description: Design system tokens and zero-regression UI guardrails for the student/teacher learning management and LaTeX exam web application.
colors:
  primary: "#9d5c63"
  primary-hover: "#874950"
  primary-dark: "#3ec6a8"
  primary-dark-hover: "#52d6b6"
  primary-dark-text: "#0a192f"
  secondary: "#15803d"
  secondary-dark: "#4ade80"
  danger: "#dc2626"
  danger-dark: "#f87171"
  background: "#fff8f7"
  background-dark: "#0a192f"
  surface: "#ffffff"
  surface-dark: "#112240"
  raised: "#f9eced"
  raised-dark: "#233554"
  text-primary: "#3f2a2b"
  text-primary-dark: "#ccd6f6"
  text-secondary: "#6d5253"
  text-secondary-dark: "#a8b2d1"
  sub-heading-bg: "#f3dadf"
  sub-heading-bg-dark: "rgba(62, 198, 168, 0.14)"
typography:
  headline-lg:
    fontFamily: Be Vietnam Pro
    fontSize: 28px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Be Vietnam Pro
    fontSize: 20px
    fontWeight: 600
    lineHeight: 1.25
  body-md:
    fontFamily: Be Vietnam Pro
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  body-sm:
    fontFamily: Be Vietnam Pro
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.5
  label-md:
    fontFamily: Be Vietnam Pro
    fontSize: 13px
    fontWeight: 500
    lineHeight: 1.4
rounded:
  sm: 6px
  md: 8px
  lg: 12px
  xl: 16px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
components:
  button-primary:
    backgroundColor: "var(--btn-primary-bg)"
    textColor: "var(--btn-primary-text)"
    rounded: "{rounded.md}"
    padding: 12px
  card-surface:
    backgroundColor: "var(--surface-color)"
    rounded: "{rounded.lg}"
    padding: 20px
---

# Toán thầy Chức (AppQuanlyHS)

## Overview
A calm, high-clarity educational workspace for mathematics teachers and students — combining class/assignment management, interactive KaTeX/MathLive math rendering, 2D/3D geometry visualization, and online exam preparation.
Two independent color modes are supported: a warm Light Mode (`data-theme="light"`, default across Landing & App) and an eye-comfortable Navy-Slate Dark Mode (`data-theme="dark"`), alongside `--app-font-scale` (70%–130%).

## Colors (Dual-Theme Architecture)
- **Light Mode — Dusty Rose & Blush (`#3F2A2B · #9D5C63 · #D8A7A7 · #F3DADF · #FFF8F7`):**
  - Canvas `--bg-color: #fff8f7` · Card `--surface-color: #ffffff` · Raised `--surface-raised: #f9eced`
  - Text `--text-primary: #3f2a2b` · `--text-secondary: #6d5253` · `--text-muted: #85686a`
  - Accent `--primary-color: #9d5c63` (hover `#874950`, white `#ffffff` button text) · Wash `--sub-heading-bg: #f3dadf`
- **Dark Mode — Navy-Slate & Calm Matte Mint (`#0A192F · #112240 · #233554 · #3EC6A8 · #CCD6F6`):**
  - Canvas `--bg-color: #0a192f` · Card `--surface-color: #112240` · Raised `--surface-raised: #233554`
  - Text `--text-primary: #ccd6f6` · `--text-secondary: #a8b2d1` · `--text-muted: #8892b0`
  - Accent `--primary-color: #3ec6a8` (hover `#52d6b6`, crisp `#0a192f` dark-navy text on solid mint buttons/pills) · Tint `--sub-heading-bg: rgba(62, 198, 168, 0.14)` / `--sub-heading-color: #5eead4`
- **Semantic Status:** Success (`#15803d` / `#4ade80`), Warning (`#b45309` / `#fbbf24`), Danger (`#dc2626` / `#f87171`).

## Typography & Math
- **Primary Font:** `Be Vietnam Pro` (`400` body, `500` labels/buttons, `600` headings — optimized for Vietnamese diacritics).
- **Numeric Precision:** `font-variant-numeric: tabular-nums` required for scores, timers, XP counters, percentages, student codes, and ID6 tags.
- **Math Formulas:** KaTeX (`1.04em` inline, `1.1em` display) and theme-aware `math-field` (`MathLive`).

## Layout, Elevation & Shapes
- 4px spacing scale (`4px`, `8px`, `12px`, `16px`, `24px`, `32px`).
- Elevation via crisp surface steps + hairline borders (`--border-color`, `--border-strong`) and restrained shadows (`--shadow-sm` / `--shadow-md`), without neon glows or `backdrop-filter: blur` overlays.
- Radii: `6px` badges/tags, `8px` buttons/inputs/list rows, `12px` cards, `16px` modals, `9999px` filter capsules.

## Do's and Don'ts (Zero-Regression Guardrails)
- **Do** preserve all `localStorage` keys, Supabase sync services (`src/services/*`), `RoleContext.jsx`, `src/utils/*` parsers/scoring, and 3D canvas geometry math (`src/components/interactive/*`).
- **Do** ensure `--btn-primary-text` (`#ffffff` in Light, `#0a192f` in Dark) is paired with active mint/rose fills for ≥ 4.5:1 WCAG contrast.
- **Do** use 100% `lucide-react` (`16–18px`, `strokeWidth={1.6}`) for structural UI icons, keeping custom visual reward icons only for achievement badges and owl rank progression.
- **Don't** introduce raw AI purple/indigo defaults (`#4f46e5`, `#6366f1`, `#7c3aed`), `transition: all`, heavy `backdrop-filter: blur`, or `font-weight: 800/900` display slop.
