# Vellum & Ink — the new UI design system

Forge Steel's new look: vellum, ink and gold, condensed uppercase headings over a book serif, tuned for phones held one-handed at the table. Each token replaces a `--fs-*` variable or an Ant Design default one-for-one (see "Mapping to Forge Steel").

## Principles

**It should feel like a book you play from.** Cream pages, an ink header with a gold rule, uppercase Barlow Condensed headings and square corners.

**Thumb first.** Everything tappable is at least 44px (`touch-min`). Primary actions sit at the bottom of the screen in the Sheet's foot or the BottomNav, never only in a top toolbar. Values that change every round get Steppers, not text inputs.

**Rules, not shadows.** Cards are separated by `hairline` borders and the ◆ divider, the way a printed book separates them. Shadow is reserved for things that float: popovers (`shadow-pop`) and the Sheet (`shadow-sheet`).

**Gold is the brand, rust is the action.** `gold` marks identity and structure: the rule under the header, the active tab, the ◆. `rust` marks what you can do: links and the primary button. Ant's blue appears nowhere.

**Colour never works alone.** Ability types, stamina states and selection each pair their colour with a word or a second visual cue.

## Visual foundations

### Colour

Two themes: **Vellum** (light) and **Ink** (dark, for the dim room at night). The `chrome` bar is near-black in both, so the header and nav look the same whichever theme a player picked.

| Role | Vellum | Ink | Where |
| --- | --- | --- | --- |
| `canvas` | #E4DFD0 | #141210 | behind everything |
| `surface` | #F2EEE3 | #1F1C18 | cards, rows, sheets |
| `surface-raised` | #F7F4EC | #28241F | stat-block bodies, open sheet |
| `chrome` | #1A1714 | #0E0C0A | header, nav, stat-block heads |
| `ink-text` | #1A1714 | #F2EEE3 | text |
| `gold` | #B8960C | #D4B23A | brand rules, active marks |
| `rust` | #8B3A1E | #D9825A | links, primary action |

Text pairs are 4.5:1 or better in both themes; control edges, focus rings and icons are 3:1 or better. Muted text is `#655C52` and readable gold is `gold-text` (`#7A6107`); plain `gold` is for rules and marks, never for text on Vellum.

Section colours (`section-heroes`, `-library`, `-session`, `-monsters`) say what area something belongs to, on tags. Ability colours are new, retuned from Draw Steel's red/blue/green/orange/purple into the palette's earthier register.

### Type

| Face | Role | Notes |
| --- | --- | --- |
| **Barlow Condensed** 500–700 | headings, labels, buttons, tabs, **numbers** | always uppercase except numbers; letter-spaced 0.1–0.22em at small sizes |
| **Crimson Pro** 400/600 | prose, ability text, descriptions | 17px body; 16px minimum anywhere you type |
| **Cinzel** 900 | the wordmark only | never for UI text |

All three are OFL-licensed Google Fonts; self-host them as woff2. Numbers use `tabular-nums` so stamina doesn't jitter as it changes. Forge Steel's `* { font-family: 'PT Sans' !important }` has to go for any of this to show.

### Space, shape, size

A 4px base: `space-1` 4 → `space-12` 48. Compact pages use a 16px gutter; medium 24px; wide 48px. Corners are square (`radius-0`) except buttons and inputs (`radius-sm`, 2px) and portrait discs (`radius-round`).

Three layouts (`useLayout`), by width and pointer: **compact** under 600px (phones: BottomNav, bottom sheets, single column), **medium** 600px and up on a touch screen, or 600–1023px with a mouse (tablets in either orientation, phones in landscape: BottomNav, list beside detail, side sheets), **wide** 1024px and up with a mouse or trackpad (`pointer: fine`: the collapsible sidebar, list beside detail, and from 1200px the section rail). Within a page, parts follow the room they have, not the layout: the hero sheet's sections are a container (`nu-sections`), and tablets share desktop's ledger top; only phones get the stacked tiles. A touch screen never gets the wide layout, however wide it is: touch layouts keep big targets and the bottom nav.

### Responsive rules

Decided 2026-12-04, from MDN's Responsive design guide, web.dev's Responsive web design basics, IEEE's responsive best practices and common practice. The app was designed desktop first; new screens are designed phone first.

1. **Phone first.** Design the phone screen first, with everything a player needs, then add for larger screens: more shown at once (rails, side panes, more columns), never more features. Write new SCSS the same way: the phone styles as the base, `min-width` (or `width >=`) queries layered on top.
2. **Every feature on every layout.** Layouts change where something is, not whether it exists. Moving it into a menu or a sheet is fine; hiding it because it doesn't fit is not (screen size doesn't predict what someone needs).
3. **Layout by input, not only width.** Width says how much fits; the pointer says how big targets must be and whether hover exists. Touch screens get the touch layout (see above). Use `(pointer: coarse)` and `(hover: hover)` in CSS for smaller differences. Go by the primary pointer (`pointer`, `hover`), not `any-pointer`: a touchscreen laptop with a trackpad is a mouse device.
4. **Touch targets** at least 44×44px on touch layouts (`touch-min`), with space between them; pad small icons to reach it. Mouse layouts can be denser.
5. **Hover is an extra.** Nothing only on hover: every tooltip or reveal also works on tap and focus. Popovers open on click in the new UI.
6. **Keyboard on mouse layouts.** Shortcuts (`/` for Find, Esc to close), visible focus rings, a sensible tab order. Never the only way to do something.
7. **Thumb reach on phones.** Frequent actions in the bottom third: BottomNav, floating buttons, bottom sheets.
8. **Breakpoints where the content breaks**, not at device sizes. Page structure (sidebar or BottomNav, rails, list beside detail) follows `useLayout`; components adapt to the space they're given with container queries (`container-type: inline-size`, `@container`), so a card works in a pane, a sheet or a full page.
9. **Fluid between breakpoints.** Grids that wrap (`repeat(auto-fill, minmax(…, 1fr))`), flex-wrap, `fr` and `%` widths, `max-width: 100%` on media. Titles and big numbers may scale with `clamp(rem, rem + vw, rem)`; never `vw` alone (it breaks zoom). Sentences (rules text, notes, helpers) use `--nu-text-body` (16px) or larger; one-line meta (counts, sources, summaries) at least `--nu-text-meta` (14px); only short uppercase chapter-face labels go smaller.
10. **Readable lines.** Cap prose at about 45–80 characters, 8–10 words (`max-width` in `ch`); on wide screens add columns or panes instead of stretching text.
11. **Safe areas and real viewport height.** `env(safe-area-inset-*)` for notches and the home bar; `dvh`, not `vh`, for full-height areas.
12. **No sideways scrolling and no clipping**, at any width or at 200% zoom; nothing with a fixed height that cuts text off. Never block zoom (no `maximum-scale` or `user-scalable` in the viewport tag). Tables that can't fit scroll inside their own box.
13. **Motion and contrast.** Respect `prefers-reduced-motion`; text contrast at least 4.5:1 (3:1 for large text, control edges and icons).
14. **Test the in-between widths**, not just devices: 390, 700, 834, 1024 and 1280px, both orientations on a tablet, both themes. For each screen check: no sideways scroll, readable without zoom, easy taps, usable with the on-screen keyboard, keyboard-usable on desktop.

## Iconography

Line icons, 1.75px stroke, 22px on 24px, drawn in `currentColor`: `chrome-text` on the bars, `ink-mid` in content. Ant's `@ant-design/icons` outlined set matches that closely enough to keep. The ◆ is the system's one ornament — use it for the divider and as a bullet, not as an icon.

## Logo

The app keeps its own mark, Forge Steel's shield (`src/assets/shield.png`).

- `shield.png`: the original, black with a white half. For light grounds (`canvas`, `surface`).
- `docs/new-ui/assets/forgesteel-shield-gold.png`: the same shape with the black in `gold` and the white half transparent, so `chrome` shows through. Use it in the sidebar, the header bar (26px) and on dark icon tiles. The original's black outline disappears on `chrome`.

## Voice in the UI

Labels are short and uppercase: **START ENCOUNTER**, **LEVEL UP**, **ROLL 2D10**. Use Draw Steel's own terms exactly (Main Action, Maneuver, Winded, Power Roll) — the UI is a rules tool and shouldn't paraphrase the book. Empty states and confirmations can carry a grand, slightly grim line, but never at the cost of saying plainly what happens.

## Page or sheet

Sheets are for a closer look at one thing without leaving the page you're on. Pages are for somewhere you stay, work in, or come back to.

| Becomes a **page** (own route, back button works) | Stays a **sheet** (glance, act, close) |
| --- | --- |
| Hero view and hero editor | Ability, feature or item details |
| Library entry (ancestry, class, monster group…) | Monster stat block opened from the turn order or the Library summary |
| Encounter / session runner | Power roll, test, saving throw (the dice dialog) |
| Settings, sourcebooks, warehouse connection | Condition and keyword rules |
| About, reference | Confirmations, "⋯" action menus, pickers, the More menu |

On medium and wide screens the Library is a list beside a detail pane, so browsing doesn't open and close anything. Heroes is a list page on every screen (decided 2026-12-01): the hero sheet is its own page with its rail, so a hero opens there rather than in a pane. A sheet never opens another sheet; if it needs to link to more, it goes to a page.

## Mapping to Forge Steel

`src/style/tokens.scss` already names colours by role with a light/dark pair. Under `html[data-ui='new']`, point those roles at these tokens:

| Forge Steel | This system |
| --- | --- |
| `--fs-canvas` | `canvas` |
| `--fs-chrome` | `chrome` |
| `--fs-surface` | `surface` |
| `--fs-surface-raised` | `surface-raised` (flat, no gradient) |
| `--fs-hover-fill` | `hover-wash` |
| `--fs-accent-wash` | `selected-wash` |
| `--fs-text` | `ink-text` |
| `--fs-border` | `hairline` |
| `--fs-control-surface` | `surface` with `control-border` |
| `--fs-accent` / `--fs-accent-light` | `rust` / `focus` |
| `--fs-shadow-raised` | none — use `hairline` |
| `--fs-shadow-ambient` | `shadow-pop` |
| `$ability-*` in `colors.scss` | `ability-*` |

Dark mode keeps using `html[data-theme='dark']`; under the new UI that block takes the Ink values. New tokens with no `--fs-*` equivalent get an `--nu-` prefix.

### ConfigProvider

When the new UI is on, `src/components/main/app-theme.tsx` passes:

```tsx
const vellum = {
  colorPrimary: '#8b3a1e',        // rust-fill
  colorLink: '#8b3a1e',           // rust
  colorText: '#1a1714',           // ink-text
  colorTextSecondary: '#3a3530',  // ink-mid
  colorTextTertiary: '#655c52',   // ink-muted
  colorBgBase: '#f2eee3',         // surface
  colorBgLayout: '#e4dfd0',       // canvas
  colorBgContainer: '#f2eee3',    // surface
  colorBgElevated: '#f7f4ec',     // surface-raised
  colorBorder: '#7e7566',         // control-border
  colorBorderSecondary: '#c8c0b0',// hairline
  colorError: '#9e2b25',          // danger
  colorSuccess: '#4a6b35',        // success
  colorWarning: '#9a5414',        // ability-move
};
const ink = {
  ...vellum,
  colorPrimary: '#a8482a', colorLink: '#d9825a',
  colorText: '#f2eee3', colorTextSecondary: '#d6cfc1', colorTextTertiary: '#a89f8f',
  colorBgBase: '#1f1c18', colorBgLayout: '#141210', colorBgContainer: '#1f1c18', colorBgElevated: '#28241f',
  colorBorder: '#7a7064', colorBorderSecondary: '#3a342c',
  colorError: '#e0705f', colorSuccess: '#9cbf7a', colorWarning: '#e39a52',
};

<ConfigProvider theme={{
  algorithm: isDark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
  token: {
    ...(isDark ? ink : vellum),
    fontFamily: '"Crimson Pro", Georgia, serif',
    fontSize: isCompact ? 16 : 15,
    controlHeight: isCompact ? 44 : 36,
    borderRadius: 2,
    boxShadow: 'none',
    boxShadowSecondary: isDark ? '0 2px 10px rgba(0,0,0,0.55)' : '0 2px 8px rgba(26,23,20,0.18)',
  },
  components: {
    Button: { fontFamily: '"Barlow Condensed", sans-serif', fontWeight: 700, primaryShadow: 'none', defaultShadow: 'none' },
    Tabs:   { inkBarColor: isDark ? '#d4b23a' : '#b8960c', itemSelectedColor: isDark ? '#f2eee3' : '#1a1714', titleFontSize: 14 },
    Tag:    { defaultBg: '#1a1714', defaultColor: '#e8d98b', borderRadiusSM: 0 },
    Drawer: { colorBgElevated: isDark ? '#28241f' : '#f7f4ec' },
  },
}}>
```

Ant runs its own colour algorithm on top of these seeds, so hover and active shades are derived; check them in both themes before trusting them.

## Components

Reference CSS for all of these is in `docs/new-ui/components.css` (class names `dd-*`; rename to the app's conventions).

### Button

Square-shouldered buttons in the chapter face, at least `touch-min` (44px) tall — the single biggest fix for tapping at the table.

**Variants**
- `dd-btn--primary` — `rust-fill` with `on-rust` text. One per screen: Start Encounter, Save, Roll.
- default — `surface` with a `control-border` edge. Everything secondary.
- `dd-btn--ghost` — `rust` text, no edge. Inline and toolbar actions.
- `dd-btn--danger` — `danger` outline. Destructive actions; always behind a confirm sheet on compact.
- `dd-btn--icon` — 44×44, needs an `aria-label`.

**Ant Design mapping.** `Button` with `type="primary"` picks up `colorPrimary: rust-fill`; set `controlHeight: 44` and `borderRadius: 2` in the ConfigProvider (see "Mapping to Forge Steel"). `ButtonGroup` toolbars with more than three actions collapse into a single "⋯" button that opens a Sheet on compact.

**Don't** use the blue Ant default anywhere, or set a button below 44px on touch devices "to fit" — wrap or overflow instead.

### Tag

A flat `chrome` chip with `gold-soft` uppercase text, square corners.

- Default — ability keywords, conditions.
- `dd-tag--outline` — low-emphasis meta (level, source book) in `ink-mid` on a `hairline` edge.
- `dd-tag--section` — set `--tag-color` to a `section-*` token; white text. Marks what kind of thing an item is in mixed lists (search results, the library).

Replaces Ant `Tag`, whose rounded pastel chips are the most "dashboard" thing in the current UI. Tags are display-only; if it's tappable, it's a Button.

### ChapterHeader

The chapter band: a gold-text `eyebrow`, an uppercase `title` in the chapter face, and a 2px `ink-text` rule beneath. Use it once per page — hero sheet, encounter, library item.

The `dd-rule` divider with its centred gold ◆ separates major parts of a long page. Use it sparingly: between, say, a hero's stats and their story, not between every section.

Replaces Forge Steel's `HeaderText level={1}` and its 5px border. Page actions that sit in `HeaderText extra` move to the AppHeader on compact.

### StatBlock

The ability card: a `chrome` header band with the name, a `surface-raised` body, and a 3px rule under the header in the ability's type colour.

Set `--type-color` to one of `ability-main`, `ability-maneuver`, `ability-triggered`, `ability-move`, `ability-villain`, `ability-perform`. The type is **always also written** in the body (`dd-stat-type`) — the six colours are similar in lightness, so colour alone never carries the type.

Power-roll tiers are a three-row list with tabular tier labels, so the eye can drop straight to the result after a roll. Full width on compact; a two-column grid of cards from `bp-medium`.

Replaces the ability panel's coloured header and the `$ability-*` SCSS colours (`rgb(220,0,0)` and friends), which clash with the palette and fail contrast in dark mode.

### Card

The one card frame (`controls/new-ui/sheet-card`): a `surface` box with a `hairline` edge and `radius-sm`. Every card is a Card with different contents (features, abilities, kits, titles, items, projects, roll modifiers). Don't build a new card frame.

- **title**: a small-caps heading (`h3`, chapter face, 12px, 0.14em, `ink-muted`).
- **band**: a `chrome` band across the top, with a 3px rule in `--nu-card-accent`. The ability card puts its name and cost here.
- **foot**: actions at the bottom, such as Roll.
- **onOpen**: the whole card opens its details. It becomes a button (Enter and Space), with a `gold` edge on hover and the focus ring.
- **bare**: no box, for a reading column (the editor).
- **wide**: spans SheetGrid's full width.

FeatureCard and the ability card (StatBlock) fill these slots. The ability card adds its type colour as the accent, a square frame and a `surface-raised` body.

### FeatureCard

A feature (class feature, ancestry trait, perk, culture or career benefit) on the hero sheet: a `surface` card with a `hairline` edge, the name as a small-caps heading in `ink-muted` (the chapter face, 12px, 0.14em), and the text below at body size. A kind can go before the name ("Perk · Put Your Back Into It"). The text has the hero's numbers worked in.

- A feature made of parts lists each part under its own bold name, split by hairlines; an ability among them is a StatBlock.
- A value the feature grants (potency resistance, a surge gain) sits under the text as a muted small-caps label and the value.
- Mechanical features (skills, languages, bonuses) don't get cards; they show up in the numbers and lists they change.

Replaces Forge Steel's `FeaturePanel` on the hero sheet. Mockup: the "box" cards in `HeroSheet`.

### ElementView

Any element shown the same way (`panels/new-ui/elements/element-view`): its description, a row of key facts (label over value, e.g. ancestry points, primary characteristics, kit bonuses, echelon), then its features and abilities as cards in groups (by level for classes and subclasses, abilities by cost, a title's benefits, a career's inciting incidents). Choices that haven't been made say what to choose and list their options, with costs where they differ.

- `ElementSheet`: in a sheet, with the kind as the eyebrow and the name as the title. The hero sheet's element links use it.
- In a picker's preview it shows its own name (`showName`). The editor's pickers use it, as do the subclass info sheet and inciting incidents.

One view for every kind, so the library can use it later too. Don't build per-kind panels.

### Portrait

A creature's round portrait (`controls/new-ui/portrait`): its picture, or its monogram in the chapter face on `chrome` with `gold-soft` letters, inside a 2px `gold` edge; greyed out when defeated. Decorative: the name is always written beside it. What it shows comes from `TokenLogic`, which the classic token uses too.

### Placeholder

A part of the new UI that isn't built yet (`controls/new-ui/placeholder`). It's a dashed `control-border` box with a gold "Not in the new UI yet" eyebrow, the name of what's missing, and a line saying what's coming or where to go meanwhile (by default: switch to the Classic view). `PlaceholderSheet` shows one in a sheet, for actions that would open a dialog.

New-UI screens never fall back to classic dialogs or panels. Anything not built yet is a placeholder, so nothing classic slips through unnoticed. Remove the placeholder when the real piece lands.

### CharacteristicMark

A characteristic as its glyph block (`controls/new-ui/glyph/characteristic-mark`), alone or with its name beside it ("◼A Agility"), the way a condition shows as its icon alone or as a chip with its name. Alone, it's read out as the characteristic's name. Potencies in rules text use the same markup. Use it wherever a characteristic sits in text; StatTiles and the sheet's chips keep their own larger layouts.

### RollMark

▲ edge, ▲▲ double edge, ▼ bane, ▼▼ double bane, plus a trailing + when more than one modifier applies. Shown beside a characteristic or skill, in `success` or `danger`. Decorative: the surrounding text carries the meaning.

### Stepper

For values that change every round — stamina, recoveries, heroic resource, surges. Two 56px-wide buttons either side of a big tabular number, with a meter below.

- The number is a button too: tapping it opens a Sheet with a numeric keypad for "take 14 damage" in one go.
- The meter is `success` → `ability-move` when winded → `danger` when dying, and the state is always also written in the label.
- Long-press on ± repeats.

Replaces `InputNumber` and the small `+`/`−` icon buttons in the hero and encounter panels, which are 32px and sit next to each other — the main cause of mis-taps at the table.

### TabStrip

A single row of uppercase tabs that scrolls sideways instead of wrapping or squashing, with a 3px `gold` underline on the selected one.

Use it for any switch between more than three views. Forge Steel uses Ant `Segmented` 86 times; on a phone a five-option Segmented either overflows the screen or shrinks its labels past reading. Keep `Segmented` only for two- or three-way toggles (Hero / Monster, Light / Dark).

Ant `Tabs` can be themed to match (`inkBarColor: gold`, `itemSelectedColor: ink-text`) rather than replaced.

### AppHeader

The compact header bar: `chrome` bar, 2px `gold` rule, the gold Forge Steel shield (`forgesteel-shield-gold.png`), the current page's title, and at most two icon actions. Anything more goes in the "⋯" Sheet. On every layout (decided 2026-12-05): a page inside an area (a hero, the editor, a Library entry, Settings) shows a back arrow in place of the shield (`usePageBack`; a page such as the editor can take Back over to ask about unsaved changes). On desktop the bar sits over the content beside the Sidebar and keeps no shield (the Sidebar has it); it has the title and the "⋯" menu, while the page's other buttons stay in its PageToolbar row.

On compact the header carries the page title, so the page doesn't spend a third of the screen on it. From `bp-wide` the Sidebar takes its place.

Replaces Forge Steel's grey `app-header` (which hides its logo below 1000px and keeps all its buttons).

### ListRow

A tappable row: 60px minimum, portrait disc, name in the chapter face, meta in `ink-muted`, one number at the end (stamina, level, count).

Selected (the acting combatant, the open hero) is `selected-wash` **plus** the name in `rust` and a ringed portrait — never the wash alone.

Replaces hero cards and combatant panels on compact, where Forge Steel's cards stack at full desktop height and you scroll past three screens to reach the fourth hero. Swipe-to-act (mark turn taken, remove) can come later; every swipe action must also exist in the row's Sheet.

### StatTiles

The five characteristics in one bordered row of equal tiles: `label` style name over a `stat` number. Fits a 360px phone without wrapping, so the row stays put as the hero sheet scrolls.

Use real minus signs (−) so negative values align with positive ones under `tabular-nums`.

**Tap to roll.** Each tile is a roll button that opens the dice dialog for a test. Anything rollable must look rollable:

- Its own box per tile with a 6px gap, `control-border` edge, `surface-raised` fill and a 2px `hairline` drop edge; it sinks and fills with `selected-wash` while pressed.
- A small rust 2d10 glyph (DS Community Glyphs+, `CommunityGlyph.dice`) under the number — the same glyph marks every rollable value, and nothing else uses it.
- At least 76px tall; the whole tile is the target; accessible name "Roll Reason test, +2".
- A one-line hint under the row on touch devices ("Tap a characteristic to roll a test"), not a tooltip.

Non-rollable numbers (stamina, recoveries, level) never get the glyph or the button styling.

### Sheet

A closer look at one thing without leaving the page: a bottom sheet on compact, a right-hand side sheet (440px) from `bp-medium`. Follow the page-or-sheet rule above; never stack a sheet on a sheet.

- `surface-raised`, `gold` top rule, `shadow-sheet`, a grip to drag it down.
- Title and a 44px close in the head; actions in the foot, full-width and **in thumb reach** — never at the top.
- Max 92% of the viewport height, body scrolls, foot stays.
- Back gesture / Escape closes it.

`Sheet` (`controls/new-ui/sheet`) draws its own frame: `title` (and `eyebrow` above it) or a `head` control in the head row, the children scrolling below, and `foot` pinned under them. New-UI sheets never wrap their content in the classic `Modal`; that wrapping is only for classic views still sent through the app's dialog drawer.

Today `use-modals.tsx` sends 52 views through one 500px `Drawer` slot in `main-layout.tsx`; in the new UI, sort them by the rule and size the sheet by layout.

### BottomNav

Compact-only primary navigation in reach of a thumb: four destinations on `chrome`, 60px plus the safe-area inset, a `gold` bar over the active one.

Heroes, Library and Session are Forge Steel's main areas; More holds settings, sync (the warehouse), and about. Used on compact and medium (phones and tablets in either orientation). On wide the collapsible Sidebar takes over.

Today Heroes / Library / Session are buttons in `app-footer.tsx`.

### Sidebar

Wide layouts only (1024px and up with a mouse or trackpad). `chrome` background, 2px `gold` right edge. Top: gold shield + "Forge Steel" in the chapter face. Items: Heroes, Library (its kinds nested beneath while Library is active), Session; the active item gets a gold ◆ and a light wash. Bottom group: Reference, Settings, Warehouse (with its sync state), and a **Collapse** toggle. Collapsed it is a 64px icon rail: labels, sub-items and the wordmark hide (use `!important` or remove conflicting inline styles so they really hide), icons centre, each link keeps `title` and `aria-label`. State persists in `options.sidebarCollapsed`.

### PageToolbar

Same three slots on every page: the title (in the header bar on every layout, since 2026-12-05; a page about one thing, a hero, shows its picture and name here and the bar names the area); secondary buttons, exactly one primary (`rust-fill`) button, and a "⋯" menu on the right. 2px `ink-text` rule beneath. On compact and medium the icon actions move into the header bar and the primary into the foot; on desktop they stay here. The "⋯" menu is in the header bar on every layout. A page with no picture, name field or buttons has no row at all. Pages with Quick actions (below) keep only their title here, plus mode switches (the hero's Sheet / Classic) and form actions (the editor's Save).

### Quick actions

`QuickActions` (decided 2026-12-04): one floating button, bottom right, on every layout (above the BottomNav on touch layouts). It's where a page's quick actions live, so a page declares them once and every layout shows them the same way: getting around (Find, Jump), creating (New Hero, Import), the page's main action (Edit hero, Next choice). Form actions (Save, Cancel) and confirmations stay in the page.

- The actions stack above the button, the first nearest it. What didn't fit and the page's other actions go in the header bar's "⋯" menu (an ActionSheet on phones, a dropdown elsewhere), never in the button (decided 2026-12-05). A page with one action runs it straight from the button.
- Phones: tapping opens a dial of labelled actions (four places); it closes once one runs or the page is tapped.
- Tablets and desktop (decided 2026-12-05): the actions are open by default and stay open; the button (Hide) folds them away or brings them back, kept in `options.quickActionsCollapsed`. Tablets show the labelled dial (six places). Desktop has no touch targets to keep, so it's a joined strip of 40px icon buttons named in tooltips, with shortcuts (eight places).
- Opening and closing animate (the actions rise out of the button, nearest first, and sink back together); not on page load, and not with `prefers-reduced-motion`.
- The button's ring fills in `gold` as the page scrolls, showing how far down it is.
- Keys: a shortcut runs its action from anywhere on the page (`/` opens Find); among the actions, arrows move and Esc returns focus to the button (closing the dial on phones).
- Find is on every layout (the Find sheet; on desktop too, since an installed PWA has no browser find). Jump is everywhere the section rail isn't: touch layouts, and desktop windows under 1200px, where the rail would squeeze the content below about 720px.
- The page's scroll content takes `nu-fab-clear`, so its end can scroll clear of the button.

### Roll button

Every ability with a power roll gets a full-width "Roll 2d10 + N" button directly above its tier rows: 44px, `surface` fill, `control-border` edge, rust text in the chapter face, the 2d10 glyph, a 2px `hairline` drop edge that collapses when pressed. Not shown in the Library (reading only) or on abilities without a roll.

### Dice dialog

A dark, gold-framed dialog in both themes (`#141210` ground, `gold` 1px frame with an inset hairline frame and ◆ corners). Header: eyebrow (test difficulty or "Power roll · action type"), title, formula. Two d10s (cream faces, gold edges, number on the top face). The running formula, the tier strip with the result highlighted, then modifier cards (68px, 3 per row on phones; two groups side by side on desktop): before the roll, Edge (tap again for double), Bane, Assist, Skill, Bonus; after the roll, Hero token reroll and Surges (power rolls only). On for a card = gold border + gold wash + `gold-soft` label. The footer's primary button states the outcome ("Apply 5 damage"). The RNG decides the result before any animation; offer "Enter physical dice"; honour `prefers-reduced-motion`.

### Monster summary (Library)

Name, level/organisation/role/EV header, keyword tags, the five-stat strip, a one-line description, then every ability as a row (name, type in its colour, a one-line summary). "View stat block" opens the full block in a sheet; "Add to Encounter" is the primary action. No roll buttons.

## Hero sheet

The hero view is a single scrolling page modelled on the printed Forge Steel character sheet, using this system's styling (not its boxed print grid). Its sections run in the table's order (what's used in play first), the same on every screen (decided 2026-11-29; the editor keeps book order). Decisions behind it:

- **Read-outs up top, controls in sheets.** The pinned top bar shows the five vitals as values only: Stamina, Recoveries, Heroic resource, Surges, Victories. Conditions are not a vital: they have their own page section, like the printed sheet's Conditions panel (a table of icons and End of Turn / Save Ends / Until Removed toggles). Tapping one opens its own sheet with the stepper and the rules help. One sheet per vital, never a shared "vitals" sheet.
- **Stamina by colour.** Green = full or healthy, orange = winded, red = dying, faded = dead. Desktop adds the tick-mark bar (−winded, 0, winded, max). Phone shows the coloured number only, since there's no room for a bar.
- **Victories, XP and respite belong together.** A respite turns victories into XP and resets them, so they share one box and one sheet. Take a respite turns the sheet into the respite: what it will change with this hero's numbers, the respite activity, the choices a respite can change (kits, choices marked for a respite), then Take the respite in the foot.
- **No duplicates.** Anything in the pinned vitals (conditions, surges, heroic resource, victories) never also appears as a page section.
- **Potency is reference, not a stat.** Abilities print it resolved, so it only appears on the Surges sheet.
- **Hero tokens are party-level**, so they're not shown on the hero sheet.
- **Navigation.** Desktop: a sticky section rail beside the content with scroll-spy. Phone and tablet: a slim current-section bar and Jump, opening the section menu. Find on page on every layout. Find, Jump and Edit hero are in the Quick actions button.
- **Layout details.** No filler cells to square off a grid: five characteristic tiles go three then two centred. Read-out boxes centre their contents. Speed and Stability don't get prime spots. They sit with Size and Disengage beside or above the characteristic tiles.
- **Header actions.** Phone header: back and name; Edit hero, Find and the rest are in the Quick actions button. Tutorial mode is rarely used and lives in the section menu or ⋯, never as a header button; sourcebooks are in the editor's General section.

### Hero sheet top bar (shrinks on scroll)

> **Not built (2026-11-20):** the app keeps the top bar at full height. The shrink was built and tried, but it felt jarring in use. The two-row layout below still applies; the compact state and animation don't.

The hero sheet's top bar is a two-row "ledger": portrait, name, identity line and actions on the first row; the five vitals and the five characteristic chips below. Once the page scrolls past about 48px it animates (about 0.25s, `ease`) into a single line:

- portrait 56 → 34px, name 32 → 20px, the identity line collapses;
- characteristic chips drop their word labels (the glyph letter identifies them) and move to the left of the same row;
- vitals switch to short labels (Rec, Vic, Cond), drop their sub-lines, and sit right-aligned. Stamina keeps a small tick bar;
- a soft shadow appears under the pinned bar. Scrolling back to the top expands it again.

Phones and tablets (decided 2026-11-29, replacing the mockups' all-`chrome` block): the portrait and identity line stay on the `chrome` header, closed by its 2px `gold` rule; the vitals sit below it on the page as one ledger strip, `surface-raised` cells divided by hairlines, three over two, scrolling away with the header.

Cells in the compact bar must not shrink below their content (`flex: 0 0 auto`), and hidden sub-lines are `display: none` so they take no width. Respect `prefers-reduced-motion` (no transition, same end states). See `mockups/HeroSheet.html`, `TopBarAnim.html` and `TopBarAnimCompact.html`.

## Book touches

Small borrowings from the printed Draw Steel books that give the app its character. The new UI draws its glyphs with community fonts, all CC BY-SA 4.0 and credited on the About page (keep the attribution):

- **DS Open Glyphs 2.0** by MrMattDollar (`src/assets/fonts/ds-open-glyphs`): the main set (characteristics, tiers, potencies, action types, ability info, stats, resources, ability-body labels, project icons).
- **DS Community Glyphs+** and **DS Community Glyphs Monsters** by Jonas Tintenseher (`src/assets/fonts/ds-community-glyphs`): what DS Open lacks (damage types, forced movement, Malice; monster roles, organizations, dynamic terrain roles).

The classic UI keeps MCDM's **Draw Steel Glyphs** (`src/assets/fonts/ds-glyphs`), which maps characters differently. Every glyph the new UI draws is named in `controls/new-ui/glyph/glyphs.ts` (`Glyph`, `CommunityGlyph`, `characteristicGlyph`, `damageTypeGlyph`, `monsterRoleGlyph`…); components never write a font character themselves. Draw them in a `nu-glyph` span, adding `nu-glyph--community` or `nu-glyph--monsters` for the community fonts. The fonts' keys were checked against the font files: DS Open's printed key labels Stability `P`, but the font has it on `q`.

| Glyph (`glyphs.ts`) | Meaning | Used for |
| --- | --- | --- |
| `characteristicGlyph` (`M A R I P`) | Might, Agility, Reason, Intuition, Presence blocks | Characteristic chips and tiles; "Power Roll + M" |
| `potencyGlyph` (`m a r i p`) with `potencyValueGlyph` (`) ! @ # $ % ^`) or `Glyph.potencyWeak` / `Average` / `Strong` (`x y z`) | A potency block joined to its <0–<6 or <WEAK / <AVERAGE / <STRONG badge, read out as "Might less than 2" | Potency checks inside rules text; values outside 0–6 keep "< N" as text |
| `Glyph.tier1` / `tier2` / `tier3` (`[ ] \`) | Tier 1 (≤11), tier 2 (12–16), tier 3 (17+) badges | Power-roll tiers on ability cards, ability sheets, the dice dialog's tier cards, kit damage bonuses |
| `Glyph.distance` / `Glyph.target` (`D T`) | Distance ruler / target | The distance and target line of an ability |
| `CommunityGlyph.dice` (Community Glyphs+ `P`) | A pair of d10s | Every rollable value: characteristic chips and tiles, roll buttons |
| `abilityTypeGlyph`, `distanceGlyph`, `Glyph.keywords`, `charge`, `freeStrike` | Action type (in its ability colour), distance by kind (melee, ranged, either, self, area, burst), keywords, charge, usable as a free strike | Ability cards: the keyword and distance lines |
| `spendGlyph`, `Glyph.triggerLabel` / `effectLabel` / `specialLabel` | The boxed SPEND 2 / TRIGGER / EFFECT / SPECIAL labels | Ability text, in place of the bold labels (`glyph-text.ts`) |
| `Glyph.size`, `speed`, `stability`, `stamina`, `recovery`, `surge` | Stat icons | The top bar's chips and the stacked stats line; the Stamina, Recoveries and Surges vitals |
| `Glyph.edge` / `doubleEdge` / `bane` / `doubleBane` | Edge and bane marks | `RollMark`: characteristic chips and tiles, skills, roll modifier cards, the reference's skills |
| `Glyph.damageImmunity` / `damageWeakness`, `damageTypeGlyph` | Immunity and weakness shields; damage types (Community Glyphs+) | Immunities & weaknesses; "6 fire damage" in rules text |
| `CommunityGlyph.push` / `pull` / `slide` | Forced movement (Community Glyphs+) | "push 3", "vertical slide 2" in rules text |
| `Glyph.prerequisites`, `projectSource`, `dice`, `projectGoal` | Project icons | Projects on the sheet and in the editor |
| Not used yet | Monster roles, organizations, terrain roles, villain actions, Malice, CRIT!, filled tiers | Monster cards and stat blocks (Library, Session), the dice roller |

Glyphs are decorative: give the element `role="img"` with an `aria-label` ("Tier 1, 11 or lower", "Might less than average"), or `aria-hidden="true"` when the text beside it already says it. In HTML, write `<` as `&lt;`.

- **Ability cards follow the book's order**: name bar (with cost), ability type, keywords (with their icon) with the action type and its icon on the right, distance (by kind) and target with their glyphs, the roll button, "Power Roll + M:", the three tiers, then the effect behind a boxed EFFECT label; a trigger gets the TRIGGER label and a spend the SPEND N badge. An italic flavour line goes under the name when the data has one.
- **Section divider**: a 1px gold line that fades out at both ends with a hollow ◇ in a gap at the centre (`.dd-divider`). Use it between sections of long pages (hero sheet, desktop and phone). List group headers get the same fading gold rule under them (`.dd-group-rule`).
- **Notched box**: a thin gold frame with clipped corners and a ◆ on the top and bottom edges (`.dd-notched`), like the book's boxed sidebars. Use it sparingly, for navigation or reference panels: currently the hero sheet's "On this sheet" rail.
