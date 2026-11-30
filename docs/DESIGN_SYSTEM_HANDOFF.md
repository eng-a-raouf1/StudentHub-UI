# StudentHub Design System & Developer Handoff

## 1. Color Tokens (`assets/css/tokens.css`)

### Brand & Accent Palette
| Token | Light Mode | Dark Mode (`html[data-bs-theme="dark"]`) | Usage |
|---|---|---|---|
| `--sh-primary` | `#132642` | `#7eaee0` (`--bs-primary`) | Primary buttons, active borders, brand accents |
| `--sh-primary-hover` | `#0d1b30` | `#a9ccf0` | Hover states |
| `--sh-primary-bright` | `#254878` | `#7eaee0` | Focus rings, highlights |
| `--sh-primary-light-accent` | `#7eaee0` | `#7eaee0` | Accessible links & icons on dark surfaces |
| `--sh-primary-soft` | `rgba(19, 38, 66, 0.1)` | `rgba(19, 38, 66, 0.1)` | Subtle tint backgrounds |
| `--sh-accent` | `#c99846` | `#e6bf73` (`--bs-warning`) | Metallic gold badges, active tab underline, focus outline |
| `--sh-accent-hover` | `#ab7e33` | `#e6bf73` | Gold hover state |
| `--sh-accent-bright` | `#e6bf73` | `#e6bf73` | Dark mode gold accent & ring |

### Surfaces & Borders
| Token | Value | Usage |
|---|---|---|
| `--sh-bg-light` | `#f4f1ea` | Light mode page canvas |
| `--sh-surface-light` | `#fdfbf7` | Light mode `.sh-card` background |
| `--sh-surface-elevated-light` | `#eceef2` | Light mode inputs & tertiary containers |
| `--sh-border-light` | `rgba(19, 38, 66, 0.12)` | Light mode card & divider borders |
| `--sh-ink-light` | `#111d2e` | Light mode primary text |
| `--sh-bg-dark` | `#09121f` | Dark mode page canvas |
| `--sh-surface-dark` | `#112036` | Dark mode `.sh-card` background |
| `--sh-surface-elevated-dark` | `#182c49` | Dark mode inputs & tertiary containers |
| `--sh-border-dark` | `rgba(126, 174, 224, 0.25)` | Dark mode card & divider borders |
| `--sh-ink-dark` | `#eef3f9` | Dark mode primary text |

---

## 2. Typography (`assets/css/styles.css`)

- **Arabic (RTL, `html[dir="rtl"]`)**: `"Cairo", system-ui, -apple-system, sans-serif` (weights: 400, 500, 600, 700, 800)
- **English (LTR, `html[dir="ltr"]`)**: `"Inter", system-ui, -apple-system, sans-serif` (weights: 400, 500, 600, 700, 800)
- **Utility Sizes**:
  - `.small` — `0.875rem` (`14px`)
  - `.x-small` — `0.75rem` (`12px`)

---

## 3. Spacing, Layout & Breakpoints

- **Container**: Bootstrap `.container-xxl` (`max-width: 1320px`)
- **Responsive Breakpoints**:
  - Mobile (`< 576px`): Single-column feed, fixed bottom tab bar (`.sh-bottom-nav`), search offcanvas sheet (`.sh-search-sheet`), 62px bottom clearance.
  - Tablet (`768px – 991px`): Two-column layout (Left sidebar + Feed).
  - Desktop (`≥ 1200px`): Three-column layout (Left sidebar + Center feed + Right announcements/friends sidebar, sticky `.sh-sticky-col`).
- **Spacing Scale**: `4px` (`p-1`), `8px` (`p-2`), `16px` (`p-3`), `24px` (`p-4`), `48px` (`p-5`).

---

## 4. Component Class Reference

| Component | Real CSS Classes | Dimensions / Radii / Notes |
|---|---|---|
| **Navbar** | `.sh-navbar`, `.sh-navbar-inner`, `.sh-icon-btn`, `.sh-nav-divider` | `min-height: 60px`, `.sh-icon-btn` `40px × 40px` (`34px` on `<576px`), `1px` vertical divider |
| **Bottom Nav (Mobile)** | `.sh-bottom-nav`, `.sh-bottom-nav-item`, `.sh-bottom-nav-item.active` | Fixed bottom, `z-index: 1030`, gold top dot indicator |
| **Cards** | `.sh-card`, `.sh-sticky-col` | `border-radius: 0.95rem`, `1px` border |
| **Buttons** | `.btn-primary`, `.btn-outline-primary`, `.btn-warning`, `.btn-outline-secondary` | `.btn-primary` uses `--sh-gradient` + `1px` gold-tinted border |
| **Filter Pills** | `.sh-filter-pills`, `.sh-pill`, `.sh-pill.active` | Horizontal `scroll-snap`, `border-radius: 9999px`, edge `mask-image` fade |
| **Avatars** | `.sh-avatar`, `.sh-avatar-xs`, `.sh-avatar-sm`, `.sh-avatar-md`, `.sh-avatar-lg`, `.sh-avatar-ring` | `xs: 24px`, `sm: 32px`, `md: 40px`, `lg: 68px` |
| **Stories** | `.sh-stories-scroll`, `.sh-story-card`, `.sh-story-card-owner`, `.sh-story-ring`, `.sh-story-ring-unseen`, `.sh-story-inner` | Outer ring `64px × 64px`, inner `58px × 58px`, owner card transparent with gold ring glow |
| **Post Card** | `.sh-post-media`, `.sh-post-chip`, `.sh-react-btn`, `.sh-reaction-dock` | Media `max-height: 440px`, `border-radius: 0.75rem` |
| **Messenger** | `.sh-split-chat-card`, `.sh-chat-msg`, `.sh-voice-player`, `.sh-voice-timer`, `.sh-mini-chat-win` | `.sh-voice-timer` uses `tabular-nums` & `white-space: nowrap` |
| **Focus Ring** | `:focus-visible` | `2px solid var(--sh-accent)` (`--sh-accent-bright` in dark mode), `outline-offset: 2px` |
