# New UI — implementation plan

A redesign of Forge Steel's look and navigation, built in this fork behind a **"Use new UI"** setting so the existing UI keeps working untouched. If it works out, it goes upstream to `andyaiken/forgesteel` as a series of pull requests, still behind the setting.

Read these before writing code:

- `docs/new-ui/DESIGN.md` — the design system ("Vellum & Ink"): principles, tokens, components, and the page-or-sheet rule.
- `docs/new-ui/tokens.json` — every colour (both themes), type style, spacing, radius, size and breakpoint, with a usage note on each.
- `docs/new-ui/components.css` — reference CSS for each component. It's a spec to translate into SCSS against tokens, not a file to import.
- `docs/new-ui/mockups/` — the screens, one HTML file each; `mockups/README.md` says which is which. Open them in a browser to see the target. They are design files: copy the structure and values, not the markup.

## Ground rules

1. **The old UI must not change while the setting is off.** Every new style is scoped under `html[data-ui='new']`; every new component renders only when `options.newUI` is true. A user who never flips the setting sees today's app, byte for byte where practical. This is what makes the work mergeable upstream.
2. **Reuse the app's logic; replace only presentation.** Hero/monster/encounter logic, data, persistence, the warehouse sync, the existing `RollModal` maths — keep all of it. New components call the same hooks and logic classes the old ones do.
3. **Keep Ant Design.** Theme it through `ConfigProvider` and wrap it; don't rip it out. Build a new component only where Ant has no good equivalent (Sheet, BottomNav, Sidebar, Stepper, StatTiles, dice dialog).
4. **Follow the repo's conventions**: tabs, single quotes, the existing ESLint config (`npm run lint` must pass), components in `src/components/<kind>/<name>/` with a `.tsx` and `.scss`, `@/` imports.
5. **Licence**: Forge Steel is GPL-3.0 and published under the DRAW STEEL Creator License. Keep `license.md` and the Creator License notice. New dependencies must be GPL-compatible (MIT, Apache-2.0, BSD, OFL for fonts).
6. **Don't touch `src/data/`** (game content) or the classic printable sheet (`classic-sheet/`) — out of scope.
7. **One phase per PR-sized branch**, merged into `new-ui` in order. Run `npm run lint` and `npm test` (vitest) before each merge, and add tests for any new logic (layout hook, roll-modifier assembly, option migration).

## Setup

- Fork is the working repo; add the original as `upstream` and keep `main` tracking it so later PRs rebase cleanly.
- Create a long-lived `new-ui` branch off `main`; each phase branches off `new-ui`.
- `npm install`, then confirm `npm run lint` and `npm test` pass on the untouched branch, so later failures are yours.

## Phase 1 — The "Use new UI" switch

The plumbing everything else hangs off.

- `src/models/options.ts`: add `newUI: boolean` (App section) and `sidebarCollapsed: boolean`.
- `src/logic/factory-logic.ts`: defaults `newUI: false`, `sidebarCollapsed: false`.
- `src/logic/update/update-logic.ts` `updateOptions`: backfill both when `undefined`, like the existing keys. Add a test in `update-logic.test.ts`.
- `src/components/modals/settings/settings-modal.tsx`: a `Toggle` labelled **"Use new UI (preview)"** at the top of the App section.
- Also honour a `?ui=new` / `?ui=classic` query parameter that sets the option, so a link can switch a player over.
- In `AppTheme` (`src/components/main/app-theme.tsx`), set `document.documentElement.dataset.ui = 'new' | 'classic'` from the option. All new SCSS lives under `html[data-ui='new']`.
- Add `src/hooks/use-new-ui.ts` returning the boolean, for components to branch on.

**Done when:** toggling the setting flips `data-ui` on `<html>`, persists across reloads, and changes nothing visible yet.

## Phase 2 — Theme: fonts, tokens, Ant Design

After this phase, the new UI changes the app's whole look while every screen works as before.

- **Fonts:** Crimson Pro (400/600, italic 400), Barlow Condensed (500/600/700), Cinzel (900, wordmark only). Self-host woff2 files in `src/assets/fonts/` (OFL; include their licence files) so the PWA works offline, with `@font-face` in `src/style/index.scss`.
- **The global font rule:** `src/style/index.scss` has `* { font-family: 'PT Sans', … !important }`. Scope it to `html:not([data-ui='new']) *` so it no longer blocks the new UI.
- **Tokens:** create `src/style/new-ui/tokens.scss` from `docs/new-ui/tokens.json`. Under `html[data-ui='new']` it re-points the existing `--fs-*` variables (the mapping table is in DESIGN.md → "Mapping to Forge Steel") and defines the new ones (`--nu-gold`, `--nu-rust`, `--nu-ability-main`, …). Vellum values under `html[data-ui='new']`, Ink values under `html[data-ui='new'][data-theme='dark']`.
- **Ability colours:** `src/style/colors.scss` `$ability-*` → under the new UI use the `ability-*` tokens. Ability type must also always be written as text (DESIGN.md, StatBlock).
- **Ant Design:** in `AppTheme`, when the new UI is on, pass the `vellum` / `ink` token sets and component overrides from DESIGN.md → "ConfigProvider". `controlHeight` 44 and `fontSize` 16 on compact; 36 / 15 from medium up.
- **Base sizes:** under the new UI, `html { font-size: 16px }` (not 14px). No input below 16px, because iOS zooms the page on focus otherwise.

**Done when:** with the setting on, the hero list, a hero sheet, the library, and the encounter runner render in Vellum and Ink with the new fonts, and nothing is Ant-blue. With it off, the app looks exactly as before. Check contrast in both themes against DESIGN.md.

## Phase 3 — Layout and navigation shell

- **Breakpoints:** `src/hooks/use-layout.ts` returning `'compact' | 'medium' | 'wide'` (below 600px, 600–1023px, 1024px and up). Leave `useIsSmall()` alone for the old UI; new components use `useLayout()`. Unit test the thresholds.
- **New shell** (`src/components/main/new-ui/app-shell.tsx`), chosen in `MainLayout` when the new UI is on:
  - **wide:** a left **Sidebar**. At the top, the gold shield (`docs/new-ui/assets/forgesteel-shield-gold.png`) and the "Forge Steel" wordmark. Then Heroes, Library (with its kinds nested beneath when active: Ancestries … Monsters, Terrain) and Session. At the bottom: Reference, Settings, Warehouse/sync status, and a **Collapse** toggle. Collapsed, it becomes a 64px icon rail (labels hidden, `title`/`aria-label` kept). Persist the state in `options.sidebarCollapsed`.
  - **compact and medium:** a dark **header bar** (shield or back arrow, page title, up to two icon actions plus a "⋯" menu) and a **BottomNav** (Heroes, Library, Session, More), 60px plus the safe-area inset. More opens a Sheet with Reference, Settings, Warehouse, About.
- The footer's Heroes / Library / Session buttons and its Reference / Settings / About / Patreon actions move into the shell. Hide `AppFooter` in the new UI.
- Mockups: `Heroes`, `HeroesCollapsed`, `PhoneHeroes`, `TabletHeroes` for the shell. The hero detail shown inside them is the old tabbed version; Phase 6 replaces it.

**Done when:** you can reach every top-level area from the sidebar (wide) and the bottom nav (compact/medium) without the footer, and the sidebar collapses and remembers it.

## Phase 4 — Page toolbar

- **`PageToolbar`** (`src/components/panels/new-ui/page-toolbar/`): an eyebrow (section · context) and a title on the left, then secondary buttons, **one** primary (`rust`) button, and a "⋯" menu. It has the same three slots on every page, replacing each page's ad-hoc `HeaderText extra` / `ButtonGroup`.
- Apply it to the hero list (New Hero primary; Import; ⋯), hero view (Edit, Export, ⋯; a Level Up primary when one is available), library list (New … primary; Sourcebooks; ⋯), and the session director and player pages (End Turn / End Round primary; Player View; Minis; ⋯).
- On compact the title and icon actions go in the header bar, and the primary action moves to the bottom of the content or the Sheet foot.

## Phase 5 — Sheets, and splitting the drawer

The biggest structural change. Today `use-modals.tsx` sends every view through one `setDrawer()` slot that `main-layout.tsx` renders as a 500px right `Drawer`.

- **`Sheet` component** (`src/components/controls/new-ui/sheet/`): a bottom sheet on compact (grip, head with title and 44px close, scrolling body, sticky foot, up to 92dvh, swipe down or back/Escape to close), a 440px right side sheet from medium up. Gold top rule, `shadow-sheet`. Built on Ant `Drawer` (placement and size by layout) is fine.
- In the new UI, `MainLayout` renders the drawer slot with `Sheet`, sized to content, instead of the fixed 500px `Drawer`.
- Then re-route by the **page-or-sheet rule** (DESIGN.md):
  - **Becomes a page** (a route; the back button works): `showSettings` → `/settings`, `showSourcebooks` → `/sourcebooks`, `showAbout` → `/about`, `onShowReference` → `/reference`. `onSelectLibraryElement` → on wide, the right-hand detail pane of the library list; on compact/medium, the existing `/library/:kind/:elementID` route as a full page.
  - **Stays a sheet:** `onSelectAbility`, `onSelectFeature`, `onSelectCharacteristic`, `onSelectMonster` (from the turn order), `onSelectTerrain`, `onSelectFollower`, `onSelectFixture`, `onShowHeroState`, `onShowParty`, `showEncounterTools`, the roll, conditions, confirmations, pickers.
- A sheet never opens another sheet. If a sheet links to something bigger, it navigates to a page.
- Mockups: `HeroesAbilitySheet`, `SessionStatSheet`, `LibraryStatSheet`, `PhoneAbilitySheet`.

**Done when:** no new-UI flow opens the 500px drawer, settings and sourcebooks are real routes, and sheets behave per layout.

## Phase 6 — Hero sheet: one page, like a character sheet

**Revised.** This replaces the earlier tabbed hero sheet (Hero / Features / Abilities tabs plus a row of action buttons that each open a drawer). If `new-ui-hero-stats` was built against the old version, adapt it to this. The roll tiles, the stamina meter and the steppers carry over; where they live changes. Full spec: DESIGN.md → "Hero sheet". Mockups: `HeroSheet` (desktop), `DeskSheetStamina`, `DeskSheetConditions`, `PhoneHeroSheet`, `PhoneHeroMenu`, `PhoneSheet*`, `PhoneHeroOverflow`, `PhoneHeroFind`.

The hero view is **one scrolling page that reads like the printed Forge Steel character sheet**, in the same section order, not a set of tabs and drawers.

- **Header** (scrolls away): portrait tile, hero name, one identity line ("High Elf · Tactician (Vanguard) · Soldier · Level 1"). Desktop: Edit (gold), a Sheet | Classic view switch, and ⋯ (Export as ▸ PDF / PDF high res / Data, Copy, Delete) on the right. PDF export works from any view: outside Classic, the classic sheet is drawn off-screen for it. No Close (the sidebar does that); no Standard abilities view (each ability group heading has a "Standard Maneuvers ⓘ" style button that opens that group's standard abilities in a sheet, so they never mix with the hero's own; changed 2026-11-27, was a switch that added them inline). Changed 2026-11-22. Phone: back, then a ⋯ menu holding **Edit hero** (Find on page moved to a floating button above Jump, 2026-11-26).
- **Pinned vitals** (sticky under the header): six equal read-out boxes. No steppers in the boxes. Each box opens its own sheet (desktop: 440px side sheet; phone: bottom sheet):
  - **Stamina**: number coloured by state, green when full or healthy (one colour, so it doesn't flip between max and max − 1), orange when winded (≤ winded value), red when dying (≤ 0), faded when dead (≤ −winded). Desktop also shows the tick-mark bar (−winded · 0 · winded · max, as in the current build). Phone: no bar, the colour carries the state. Sheet: stepper, an amount field with Damage and Heal, temporary stamina, thresholds.
  - **Recoveries**: current / max, "N stamina each". Sheet: "Spend a recovery (+recovery value)", stepper, how it works.
  - **Victories**: count, "XP n · respite". Sheet: victories stepper, XP, **Take a respite** (victories become XP, then reset to 0; restores Stamina and Recoveries), Wealth and Renown. Victories, XP and respite always live together.
  - **Heroic resource** (Focus here; the class's resource in general). Sheet: stepper, the class's "gaining" rules, what abilities cost.
  - **Conditions** (changed 2026-11-22): not a vital. Its own page section, like the printed sheet's Conditions panel: a table with each condition's game-icons icon and ◇ toggles for End of Turn / Save Ends / Until Removed, custom conditions, the save note; beside it immunities, weaknesses, conditions you inflict and a Condition rules link. Desktop: after Equipment & kit. Phone: right after characteristics.
  - **Surges**: count. Sheet: stepper, "1 surge = +damage, 2 surges = +1 potency", the hero's potency values as a reference, how surges are gained.
  - Phone layout: 3-column grid (Stamina, Recoveries, Victories / Focus, Surges), contents centred, Desktop: one row of five, Stamina wider, Victories last.
- **Characteristics**: five roll tiles (tap or click to roll a test via the dice dialog), plus Size, Speed, Disengage and Stability. Desktop: in the pinned block, beside the tiles. Phone: at the top of the first section, the Size/Speed/Disengage/Stability row above the tiles, three tiles then two centred (no filler cell).
- **Sections, in the printed sheet's order**: Equipment & kit → Conditions → Class features → Culture → Career (and complication) → Skills → Ancestry traits & perks → Abilities (cards; roll button above the tiers on every ability with a power roll) → Titles & treasures → Projects → Notes (+ roll modifiers).
- **Nothing appears twice.** Conditions, surges, victories/respite and the heroic resource live in the vitals and their sheets only (conditions in their own section), never also as page sections. Potency is not a section: abilities already show it resolved (M<0, M<1…), and it appears only as a reference on the Surges sheet.
- **Getting around:**
  - Desktop: a sticky **section rail** to the left of the content, with the current section highlighted (scroll-spy) and Customize / Hero options below. Use the browser's own Ctrl/Cmd+F for find. Don't build an in-app find on desktop.
  - Phone: a slim sticky bar naming the current section (tap opens the menu), and a **Jump** floating button (bottom right, above the bottom nav) that opens a full-screen **section menu** listing every section, plus Export and Hero options. Picking an entry scrolls to it. A **Find** floating button stacked above Jump (also in the editor) opens a **Find sheet**: a search field and a list of matches, one per card (name, section, snippet). Picking one closes the sheet, scrolls there, outlines the card and highlights the matches for a few seconds (changed 2026-11-27; was a search bar pinned in the header) (browser find isn't reachable in an installed PWA).
- Hero tokens are a party resource. Don't show them on the hero sheet (they appear in the dice dialog's after-roll cards).
- Wire everything to the existing hero model and logic (`HeroLogic`, hero state). Respite should reuse whatever the current "Take a Respite" action does, plus the victories → XP conversion.
- **Clarifications (decided after the mockups):**
  - In the identity line, ancestry, class (with subclass) and career are links that open their description sheets.
  - Skills are read-only on the sheet: every skill listed, the hero's marked ◆ (lost ones struck through). Change them in the builder. (Tap-to-toggle was built, then dropped on 2026-11-20.)
  - Sections not in the mockup appear only when the hero has them, each with a rail/menu entry: **Retinue** (followers, companions, summons) after Abilities, and **Other features** for anything that fits no other section.
  - The Conditions section also offers **Until removed** as an end type, and a **+ Custom condition** row.

- **Top bar and book touches (second mockup round; DESIGN.md → "Hero sheet top bar", "Book touches"):**
  - [x] Desktop: the header joins the pinned bar as a two-row ledger (portrait, name, identity line, Edit / view switch / ⋯; then the vitals as divided cells, Victories last; then five characteristic chips with glyph letters, with Size, Speed, Disengage and Stability beside them).
  - Dropped: the shrink-to-one-line on scroll. Built and tried, but it felt jarring in use, so the bar stays full height (decided 2026-11-20).
  - [x] Phone and tablet: the vitals scroll away with the header; only the current-section bar is pinned. Sections in the table's order (characteristics, skills, abilities, then the rest). The first section has no heading of its own (the bar names it).
  - [x] Glyph letters on characteristic tiles and chips; tier glyphs on kit damage bonuses.
  - [x] ◇ dividers between sections; fading gold rule under ability group headings; notched "On this sheet" rail.
  - [x] Book-style ability cards: name bar with cost and action-colour rule, signature / heroic, flavour, condition warnings, keywords with action type, distance and target glyphs, roll button, "Power Roll + M:", tier glyphs, **Effect:**.
  - Kept from the first round: ability group headings (Main actions, Maneuvers…). The mockup's hero has too few abilities to need them.

## Phase 6b — Hero editor

Decided 2026-11-25 (no mockup): **guided steps**, **list + preview** pickers, keep **Save / Cancel**, keep **Unselect** as it works today, keep the separate **Selections** step. New UI only: the classic editor is unchanged (`useNewUI()`).

- **Step rail** (desktop): a sticky column left of the content, like the hero sheet's section rail. One row per step (Start, Ancestry, Culture, Career, Class, Complication, Selections, Details): a status mark (✓ done, ● in progress, ○ not started, – optional), the name, and a count of open choices when there are any. The current step is highlighted. Clicking goes to that step.
- **Phone and tablet:** a slim bar at the top, "3 of 8 · Career · 2 left ▾", that opens a sheet listing the steps the same way.
- **Back / Next** under the content: "‹ Culture" and "Class ›", naming the neighbouring steps.
- **Open choices:** each unmet requirement counts 1 (no environment, organization or upbringing; no inciting incident; characteristics not assigned; each subclass still to pick) and each unchosen choice feature counts 1.
- **Pickers** (Ancestry, Culture, Career, Class, Complication, when nothing is picked yet): a searchable list of names with a one-line summary; the highlighted one's full description beside it with **Choose**. Culture keeps its groups (your ancestry's culture, ancestral, professional, bespoke). **Random** sits with the list. Phone: the list, and tapping a row opens a sheet with the description and Choose.
- **Once picked:** the pick's name at the top of the step with **Unselect**, then the pick's description and its choices, as today.

### Revision (2026-11-26): steps follow the book, pages flow as one column

The first build kept the classic two-column layout of bordered cards, which wastes desktop width and clashes with the step rail. Revised:

- **Six steps, following *Draw Steel: Heroes*** ("Making a Hero" and the contents): **Start** (step 1, *Think*), **Ancestry**, **Background** (Culture + Career, as chapter 4), **Class**, **Complication** (optional), **Finish** (skill and language picks, as the *Choosing Skills* sidebar recommends, then name, portrait, folder). Old tab URLs still work: `culture` / `career` open Background scrolled to that part, `selections` / `details` open Finish. The classic editor keeps its eight tabs.
- **Start:** the *Think* questions with a notes box (saved to the hero's notes), an overview row per step (status, what it gives, current pick, link), and sourcebooks.
- **One reading column** (~760px) beside the rail, no cards: the pick's name with **Change**, its description, then each feature once, in order. A feature that needs a choice shows its control right under its text, and a status mark (● to choose / ✓) on its heading.
- **Picking:** one-pick steps (Ancestry, Class, Complication) keep the list + preview on the page. Background's two parts each show a **Choose…** prompt that opens the list + preview in a large dialog on desktop; on phone and tablet the list sits inline in the part.
- **Rail:** Background lists Culture and Career under it, each with its own mark and count.
- **Identity in the header** (2026-11-26): the editor header shows, on every step, the hero's portrait (click to choose; with a picture, a menu to change or remove it), the name with an **Edit** button that turns the title into a field in place, the name suggestions button inside the field (an unnamed hero starts in the field, placeholder "Name your hero"), and the identity line followed by the folder as its own button ("Add to folder" when none). On phones there's no room to keep them on every step, so they sit at the top of Start (**Name & portrait**) instead, and the top bar reads "New Hero" / "Edit Hero". So the last step is only **Skills** (skill and language picks), and Details' tutorial mode and extensions move to Start under **Options**; `details` URLs open Start.
- **Phones** (compact only): no header search, no Back / Next. Under the top bar, in place of the identity line and folder (which are on Start), a strip of Ant `Steps` dots, one per step (filled when done, ringed when current), that go to their step; under it the current step's name and open count ("3 of 6 · Background · 2 left ▾") opens the full step list with Culture and Career as parts. Search sits at the top of each pick list, sticky while the list scrolls, only when a list is showing. Tablet keeps the bar, Back / Next and header search.
- First pass converts Start, Ancestry, Background, Complication and Finish; Class keeps its current layout until the next pass.
- Build deviations (2026-11-26): a bespoke culture's Environment, Organization and Upbringing show their pick with Remove only, since their text is already in the features below; Ancestry and Complication pickers have a one-word eyebrow above the list; moving between steps starts the page at its top; the search uses the classic editor's word-match rule.

### Revision 2 (2026-11-26): one continuous scroll, like the hero sheet

Steps gave way to one scrolling page in book order, with the hero sheet's navigation, so a hero is read and built the same way.

- **Sections, in order:** Name & portrait (phones only; the header has it elsewhere), Think, Ancestry, Background (parts Culture, Career), Class (parts Class, then Level 1…N), Complication (optional), Skills & languages, Options (sourcebooks, tutorial mode, extensions).
- **Navigation is the hero sheet's:** desktop section rail with scroll-spy (plus each section's ✓ / ● / ○ mark and open count, Culture and Career listed under Background) and sticky headings — section heading pinned, part heading pinned under it; phones and tablets get the current-section bar and the **Jump** button and menu. Scroll-spy and Jump are shared code with the hero sheet. No Back / Next, no step bar or dots.
- **Pinned headings carry the pick:** `ANCESTRY · DWARF ● 2 [Change]`, so a long feature list never loses which pick it belongs to.
- **Next open choice:** at the foot of the rail and in the Jump menu; scrolls to the first ● Choose.
- **Picking is always a dialog:** every empty element is a **Choose…** prompt; the list + preview opens in a large dialog on desktop and a sheet on phones (tap a row for its preview, Back to the list). Search and Random live in the dialog; the header search goes. **Change** reopens it.
- **Class in the flow:** level, characteristics, subclass, then a part per level. Levels below the current one with nothing open start collapsed to one line ("Level 2 · 3 features ✓").
- **URLs:** `/hero/edit/:id/:page` still works; it opens the page scrolled to that section or part.
- Build deviations (2026-11-26): no separate element heading (the section and part heads carry the name and **Change**, so ElementFlow has no header row); **Random** draws from the rows the dialog's search leaves, so it has no page-level `onRandom`; each part is a `nu-edit-part` block so its sticky heading stays inside it; levels with no features are not listed; there is no **Unselect** in the sheet (**Change** replaces); the phone Jump menu and the desktop rail share the hero sheet's scroll-spy and Jump code, but the rail markup is still written out in both places.

## Phase 6c — Ability sheet

Added 2026-11-27. Abilities on the new hero sheet (cards, Roll buttons, the standard abilities sheet, Find results) open the new UI's own **ability sheet** instead of the classic ability dialog: a bottom sheet on phones, a side sheet otherwise (`ability-sheet.tsx`).

- **Card** view: the head reads "From <source>" over the name; a **Customize** button above the hero sheet's ability card (plain, no Roll button), and the roller under it; the tier rolled is picked out on the card. The roller is the classic `DieRollPanel` until Phase 7 replaces it.
- **Customize** (from the button, not a tab; 2026-11-28): name, description, notes, cost / distance / damage modifiers, power roll characteristic, **Reset to default**, and **Done** back to the card. Changes apply as you make them (same `abilityCustomizations` as the classic dialog). A customized ability says so on its card ("Customized" in the kind line), on the sheet and in the ability sheet.

## Phase 6d — Structure

Added 2026-11-27, after the hero sheet and editor grew shared pieces inside the hero-sheet folder.

**Where things stand.**

```
App shell (main/new-ui): AppShell → Sidebar | HeaderBar + BottomNav + MoreDrawer; PageChromeContext; new-ui-theme.ts
Page layer (panels/new-ui): PageToolbar (ActionSheet, useToolbarActions), HeroIdentityLine
Controls (controls/new-ui): Sheet, Stepper → ValuePrompt, StatTiles, ConditionIcon
Hero sheet (panels/new-ui/hero-sheet): HeroSheet → HeroVitals, HeroConditions, hero-sheet-sections
  shared with the editor, but living here: AbilityCard, FeatureCard, AbilitySheet, FindSheet, SectionJump, useScrollSpy
Hero editor (panels/new-ui/hero-edit): EditSheet → EditPart, ClassParts, BackgroundParts; ElementFlow → FeatureCard;
  PickPrompt/PickDialog → ElementPicker; EditPortrait / EditableName / EditFolderButton
```

Problems: shared components sit in the hero-sheet folder and all depend on one 2,260-line `hero-sheet.scss`; `hero-sheet-sections.tsx` defines the layout primitives (`Card`, `Link`, `Empty`, `SheetGrid`) beside ~15 sections; the section heading markup is written out twice (sheet and editor). Design-system components not yet in code: Tag (antd `Tag` still used), ChapterHeader, ListRow, TabStrip (antd `Segmented` still used), Roll button (inline in the ability card). Classic code still underneath: the editor's choice pickers (`FeatureConfigPanel`), pick-dialog previews (element panels, select modals), `SkillsLanguagesSection`, `class-section`, the sourcebooks / tutorial / extensions panels; on the sheet, the retinue section, the ability sheet's roller, and the dialogs it opens (hero state, elements, characteristic, reference); `InfoFeature` as the fallback for text-less features.

**Order.**
1. Move the shared components to `panels/new-ui/elements/<name>/` (ability-card, ability-sheet, feature-card, find-sheet, section-jump) and `useScrollSpy` / `usePinnedHeight` to `src/hooks/`, each with its own SCSS split out of `hero-sheet.scss`. No visual change.
2. `controls/new-ui/sheet-card/` (Card, Link, Empty, SheetGrid) and `controls/new-ui/section-head/` (SectionHead: the ◆ heading, its rule and the controls after it, used by the sheet and the editor), with their styles. No visual change.
3. Tag and TabStrip.
4. Classic pieces, most used first: hero state dialogs, choice pickers, pick previews.

## Phase 6e — Leftovers (classic code under the hero sheet and editor)

Added 2026-11-27, after Phase 6d steps 1–2. Each step is its own commit and check-in. "Sheet" means the new UI `Sheet` (bottom sheet on phones, side sheet otherwise) unless it says otherwise.

1. **ElementView** (`panels/new-ui/elements/element-view/`): one reading view for an ancestry, culture, career, class, subclass, complication, kit or title: name, a meta line, the description, then each feature as a `FeatureCard` (abilities as ability cards), in the same order as the editor's reading column. Used by:
   - an **ElementSheet** that replaces the classic element dialog when the hero sheet opens a name (ancestry, culture, career, class, complication, kit, title);
   - the editor's **pick-dialog previews**, replacing the classic `AncestryPanel` / `CulturePanel` / `CareerPanel` / `ClassPanel` / `ComplicationPanel` / `SubclassPanel`.
   Monsters, followers and fixtures keep the classic dialog until the Library (Phase 8).
2. **Choice controls in the editor**, replacing `FeatureConfigPanel` type by type, most common first: SkillChoice, LanguageChoice, Perk, Kit, ClassAbility, Choice (pick a feature), Domain, then the rest (AncestryChoice, AncestryFeatureChoice, Companion, Complication, DomainFeature, ItemChoice, Retainer, SkillCancelChoice, SummonChoice, TaggedFeatureChoice, TitleChoice, Toggle). Pattern: the feature's text, then what's chosen as plain chips, then **Choose…** / **Change** opening the editor's existing PickDialog (list + preview + search). Types not yet converted keep the classic panel.
3. **Hero state dialogs used at the table**, as sheets in the hero sheet's style: Inventory, Titles, Projects, Conditional features, Take a respite, then Resources (XP, wealth, renown, level up). The vitals sheets (stamina, recoveries, surges…) already exist.
4. **Characteristic sheet**: the value, what it's used for, the skills and abilities that use it, and the roller (classic until Phase 7).
5. **Editor sections**: Skills & languages (replacing `SkillsLanguagesSection`), class characteristics and level (replacing `class-section` pieces), and the Options section's sourcebooks / tutorial / extensions panels restyled in place.
6. **Housekeeping**: a home for the `.nu-glyph` styles (with StatTiles, not the ability card); the scrolling-page layout (scroll container, rail, sections, current-section bar) out of `hero-sheet.scss` into a shared stylesheet the editor imports instead of `hero-sheet.scss`; short summaries in `FeatureCard` for the common mechanical features (bonus, speed, size, language, proficiency, damage modifier) so `InfoFeature` is only a last resort.

**Not in this phase:** the roller (Phase 7), the retinue section (with the Session work, Phase 9, since it's monster stat blocks), the Customize and Hero options dialogs (rarely used; editor territory), the rules Reference dialog, and Tag / TabStrip (the new UI uses no antd `Tag`, and its `Segmented` controls have ≤3 options, which DESIGN.md allows).

## Phase 7 — Dice dialog

A new roll dialog for the new UI that reuses `RollModal`'s logic (characteristics, `RollState` edges/banes, condition warnings). Extract the maths into a pure function in `src/logic/` and test it.

- **Look:** a dark, gold-framed centred dialog in both themes (phone: nearly full screen above the bottom nav; tablet 560px; desktop 600px). A header with the test or ability name and the formula; **two d10s**; the running formula ("2d10 + 2 Reason + 2 Strategy + 2 Edge"); the tier strip with the result highlighted.
- **Modifier cards** (68px tap targets, toggled on with a gold border and fill):
  - *Before the roll:* Edge (tap again for a double edge), Bane, Assist, Skill (pre-selected when the hero has an applicable skill), Bonus (kit, item, title).
  - *After the roll:* Hero token: Reroll (from the party's `heroTokens`), and Surges (power rolls only: +X damage each, from the hero's surges).
  - Cards are pre-selected only when the data says they apply; otherwise they start off.
- **The result is decided first, then animated.** Pick the dice values with the RNG, then show them. Never let an animation or physics decide the result. Offer **"Enter physical dice"** for people rolling real dice.
- **Animation (optional, last):** `three.js`, lazy-loaded the first time the dialog opens. Two d10 meshes (pentagonal trapezohedron; geometry exists in the MIT-licensed `threejs-dice` project) spin in place, tumble for about 1s on tap, and settle on the chosen faces. A second tap skips; `prefers-reduced-motion` skips straight to the result. Static SVG dice (as in the mockups) are the fallback and the first version.
- The footer's primary button states the outcome: "Apply 5 damage", "Done".
- Mockups: `PhoneRollTest`, `PhoneRollPower`, `DeskRollTest`, `DeskRollPower`, `TabletRollPower`.

## Phase 8 — Library

- On wide and medium, a list of groups/elements beside a detail pane. On compact, the list as a page and the element as its own page.
- **Monster summary card** in the detail pane: name, level, organisation and role, EV, keyword tags, the five-stat strip, a one-line description, and **every ability listed** (name, type, a one-line summary). Then "View stat block" (opens the full stat block in a side/bottom sheet) and "Add to Encounter" (primary). No roll buttons in the Library; it's for reading.
- Mockups: `Library`, `LibraryStatSheet`, `PhoneLibrary`.

## Phase 9 — Session (encounter runner)

- **Top strip:** Round, Malice (stepper), Victories.
- **Turn order:** grouped Heroes / Director. Each row has a portrait disc, name, meta, a thin stamina meter and current stamina, plus an "acting" state (selected wash, rust name, ringed portrait) and an "acted" state (dimmed). Move the inline styles in `encounter-run-panel.tsx` into SCSS.
- **Acting combatant panel:** a stamina control (tap the number to type), temp stamina, conditions (tags + "Add condition"), this turn's actions (Main / Maneuver / Move toggles), notes. "Stat block" opens the monster's sheet, whose abilities have roll buttons. On compact, the acting combatant opens as a bottom sheet with End Turn in its foot.
- **Director roll dialog:** the same dice dialog, with Malice spends as its after-roll cards in place of hero tokens and surges.
- Mockups: `Session`, `SessionStatSheet`, `PhoneSession`.

## Phase 10 — Polish and upstream prep

- Check every screen at 390, 834 and 1440px wide, in both themes. Tap targets ≥ 44px; text contrast ≥ 4.5:1 (3:1 for large text, control edges and icons); visible focus rings; keyboard paths through the sidebar, sheets and dice dialog.
- Hover-only popovers (`trigger='hover'`, two of them) switch to click in the new UI.
- Not yet designed, so use the tokens and existing patterns: monster role colours (`$monster-*`), Select/Input/checkbox styling, the tactical map, the classic sheet.
- **Upstream:** open PRs in phase order, each behind `options.newUI`, starting with Phases 1–2: they change only the look and are the easiest to accept.

## Open questions for Cooper

- Should the setting also be offered on first launch (a one-time "Try the new UI" prompt), or only in Settings?
- Should three.js animation ship in the first dice version, or come after the static dialog?
- Does the fork deploy anywhere players use? If so, keep the source public (GPL).
