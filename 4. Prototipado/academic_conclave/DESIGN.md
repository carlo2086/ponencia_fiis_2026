---
name: Academic Conclave
colors:
  surface: '#f8f9ff'
  surface-dim: '#ccdbf3'
  surface-bright: '#f8f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#eff4ff'
  surface-container: '#e6eeff'
  surface-container-high: '#dce9ff'
  surface-container-highest: '#d5e3fc'
  on-surface: '#0d1c2e'
  on-surface-variant: '#434750'
  inverse-surface: '#233144'
  inverse-on-surface: '#eaf1ff'
  outline: '#747781'
  outline-variant: '#c4c6d2'
  surface-tint: '#3c5d9d'
  primary: '#002353'
  on-primary: '#ffffff'
  primary-container: '#0f3876'
  on-primary-container: '#84a4e8'
  inverse-primary: '#aec6ff'
  secondary: '#904d00'
  on-secondary: '#ffffff'
  secondary-container: '#fe932c'
  on-secondary-container: '#663500'
  tertiary: '#002b0e'
  on-tertiary: '#ffffff'
  tertiary-container: '#004419'
  on-tertiary-container: '#3aba5e'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#d8e2ff'
  primary-fixed-dim: '#aec6ff'
  on-primary-fixed: '#001a42'
  on-primary-fixed-variant: '#214583'
  secondary-fixed: '#ffdcc3'
  secondary-fixed-dim: '#ffb77d'
  on-secondary-fixed: '#2f1500'
  on-secondary-fixed-variant: '#6e3900'
  tertiary-fixed: '#7ffc97'
  tertiary-fixed-dim: '#62df7d'
  on-tertiary-fixed: '#002109'
  on-tertiary-fixed-variant: '#005320'
  background: '#f8f9ff'
  on-background: '#0d1c2e'
  surface-variant: '#d5e3fc'
typography:
  display-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 48px
    fontWeight: '700'
    lineHeight: 56px
    letterSpacing: -0.02em
  display-lg-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.01em
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.015em
  headline-lg-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  headline-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  title-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 26px
  title-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 24px
  title-sm:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 26px
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 22px
  body-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 18px
  label-lg:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
  label-md:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.02em
  label-sm:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '600'
    lineHeight: 14px
    letterSpacing: 0.04em
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  gutter: 1.5rem
  gutter-sm: 1rem
  margin: 2rem
  margin-sm: 1rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2.5rem
---

## Brand & Style

This design system establishes an authoritative, academic, and modern institutional aesthetic for the VIII Ciclo de Conferencias y Talleres FIIS 2026 at the Universidad Nacional Agraria de la Selva (UNAS). The visual identity balances prestigious university tradition with modern technological efficiency required for real-time attendee management, credential scanning, and event scheduling.

The design movement is **Corporate / Modern Institutional** combined with structural clarity. It emphasizes clean white and cool off-white surfaces, razor-sharp architectural borders, deliberate typographic hierarchy, and purposeful chromatic accents. The interface prioritizes high-throughput readability under varied lighting conditions (e.g., registration desks, sunlit hall foyers, mobile field validation) while projecting academic rigor, institutional legitimacy, and engineering excellence.

## Colors

The palette establishes institutional solemnity and high-speed operational clarity.

- **Primary (`#0F3876` / Deep Institutional Blue):** Anchors primary brand touchpoints, top navigation bars, key call-to-actions, and structural header panels. It invokes academic authority, institutional heritage, and intellectual stability.
- **Secondary (`#D97706` / Academic Gold Amber):** Deployed selectively for academic honors, keynotes, distinction tags, active session highlights, and focus indicators.
- **Tertiary & Semantic Feedback:**
  - **Success (`#16A34A`):** Immediate visual confirmation for valid attendee accreditation, successful DNI scanning, and certified attendance.
  - **Critical/Error (`#DC2626`):** Instant identification of duplicate entries, unregistered DNI reads, or access restrictions.
  - **Information/Progress (`#0284C7`):** Neutral status indications, awaiting reader inputs, and schedule transitions.
- **Neutral & Structural Foundations:**
  - Canvas / Surface Base: `#F8FAFC` (Slate 50) and `#FFFFFF` (Pure White).
  - Borders & Dividers: `#E2E8F0` (Slate 200).
  - Primary Typography: `#0F172A` (Slate 900) providing compliant AAA contrast for scan stations.
  - Secondary Typography: `#475569` (Slate 600) for metadata, timestamps, and category captions.

## Typography

The typographic hierarchy implements **Plus Jakarta Sans** for display, section titles, and keynote speaker cards, instilling contemporary engineering leadership and crisp geometry. **Inter** handles all narrative body copy, credential tables, dynamic accreditation counters, and operational inputs where tabular alignment, numerical legibility (DNI numbers, student IDs, session hours), and strict neutral clarity are vital.

Data-heavy components such as accreditation logs and identity validation cards should enforce font feature settings `tnum` (tabular numbers) and `cv05` for unambiguous character distinction.

## Layout & Spacing

The layout model is anchored to a structured 12-column responsive fluid grid designed for density and predictability:

- **Desktop (1024px+):** 12 columns with `2rem` outer margins and `1.5rem` gutters. Layout accommodates split views: live check-in feed on one side and attendee detail/verification on the other.
- **Tablet (768px - 1023px):** 8 columns with `1.5rem` margins and `1rem` gutters. Ideal for front-desk tablets mounted horizontally for rapid manual search and barcode/RFID input.
- **Mobile (< 768px):** 4 columns with `1rem` outer margins and `1rem` gutters. Handheld barcode scanners and supervisor inspection views reflow into single-column vertical stacks.

Components align strictly to an 8px spatial interval, with a 4px half-unit for dense data tables and micro badges.

## Elevation & Depth

Visual hierarchy uses **tonal layer separation paired with low-contrast structural outlines**, minimizing deep drop-shadows to ensure high legibility under glare:

- **Level 0 (Base Canvas):** `#F8FAFC`, background foundation.
- **Level 1 (Card & Content Blocks):** `#FFFFFF` bordered with 1px solid `#E2E8F0`. Elevation is flat; separation occurs through precise line boundary definition.
- **Level 2 (Interactive Floating / Active Scanning Cards):** `#FFFFFF` paired with an ambient shadow (`0px 4px 12px -2px rgba(15, 23, 42, 0.06), 0px 2px 4px -2px rgba(15, 23, 42, 0.04)`) and a 1px border (`#CBD5E1`).
- **Level 3 (Modal Dialogs & Validation Overlays):** `#FFFFFF` floating over a semi-transparent scrim (`rgba(15, 23, 42, 0.45)`) using deep soft diffusion (`0px 20px 25px -5px rgba(15, 23, 42, 0.1), 0px 8px 10px -6px rgba(15, 23, 42, 0.06)`).

## Shapes

The design uses **Soft (Level 1)** geometric treatment. Base elements carry a `0.25rem` (4px) corner radius, interactive cards and table containers apply `0.5rem` (`rounded-lg`), and focal modal panels use `0.75rem` (`rounded-xl`).

This creates a disciplined, academic atmosphere without the harshness of completely sharp corners or the playfulness of pill shapes. Status chips and verification badges maintain tight, crisp borders that reinforce institutional precision.

## Components

### Buttons & Interactive Triggers
- **Primary:** Filled `#0F3876` with `#FFFFFF` text, `0.25rem` border radius, subtle hover shift to `#0B2550`. Active states trigger a 2px inner focus ring `#D97706`.
- **Secondary:** Surface `#FFFFFF` with 1px border `#0F3876`, `#0F3876` text. Hover brings `#F1F5F9`.
- **Accent / Special Action:** `#D97706` background with `#FFFFFF` bold text, used for primary registration checkout or final attendance issuance.
- **Destructive:** Surface `#FEF2F2` with 1px border `#DC2626` and `#DC2626` text.

### DNI & Badge Input Fields
- Inputs must be optimized for barcode/RFID hardware emulators and manual typing.
- Default state: `#FFFFFF` fill, 1px border `#E2E8F0`, `#0F172A` text, 44px min touch/target height.
- Focus state: Border transitions to `#0F3876` with an outer halo of `0 0 0 3px rgba(15, 56, 118, 0.15)`.
- Monospace mode enabled for 8-digit DNI and student code validation routines.

### Status Chips & Validation Badges
- **Valid / Accredited:** `#DCFCE7` background, `#166534` text, 1px border `#86EFAC`.
- **Duplicate / Error:** `#FEE2E2` background, `#991B1B` text, 1px border `#FCA5A5`.
- **Pending / Waiting:** `#FEF3C7` background, `#92400E` text, 1px border `#FCD34D`.
- **Student / Professional Track:** Small uppercase label typography (`label-sm`), neutral background `#F1F5F9`, border `#CBD5E1`.

### Registration Desk Verification Cards
- High-contrast card structure displaying real-time scanned attendee data: Photo container (left/top), bold attendee name (`title-lg`), DNI string in tabular numerals, and academic status banner.
- Real-time feedback pulses border to `#16A34A` for 1.2s upon valid scan, or `#DC2626` with an audible trigger state upon error.

### Conference Agenda & Workshop Lists
- Divided rows with 1px border `#E2E8F0`, using 16px vertical padding.
- Keynote speeches feature a 4px left-border accent in `#D97706`, while workshops and research tracks utilize `#0F3876`.