# New UI — plan

A redesign of Forge Steel's look, navigation and interaction, built in this fork behind a **"Use new UI"** setting so the existing UI keeps working untouched. It's a different UI/UX, not a theme: new screens are built from the new UI's own blocks, never from classic dialogs or panels. If it works out, it goes upstream to `andyaiken/forgesteel` as a series of pull requests, still behind the setting.

Read these before writing code:

- `docs/new-ui/DESIGN.md` — the design system ("Vellum & Ink"): principles, tokens, the building blocks, and the page-or-sheet rule.
- `docs/new-ui/tokens.json` — every colour (both themes), type style, spacing, radius, size and breakpoint, with a usage note on each.
- `docs/new-ui/components.css` — reference CSS for each component. It's a spec to translate into SCSS against tokens, not a file to import.
- `docs/new-ui/mockups/` — the screens, one HTML file each; `mockups/README.md` says which is which. They are design files: copy the structure and values, not the markup.

## Ground rules

1. **The old UI must not change while the setting is off.** Every new style is scoped under `html[data-ui='new']`; every new component renders only when `options.newUI` is true. This is what makes the work mergeable upstream.
2. **Share the logic; replace the presentation.** Hero, monster and encounter logic, data, persistence and the warehouse sync stay. Game logic that lives inside a classic component (a panel, a dialog, a select modal) may be moved into the shared `src/logic/` classes, with the classic component switched to call it and a test added. Renderers only format.
3. **No classic UI inside new screens.** A new-UI screen never opens or renders a classic dialog or panel. If its new version isn't built yet, it shows a **Placeholder** saying what's missing and where to go meanwhile.
4. **Building blocks, not one component per screen.** Card, Sheet, ElementView, Stepper, ValuePrompt, PickDialog and the rest (DESIGN.md) are reused everywhere; build a new block only when none fits.
5. **Keep Ant Design.** Theme it through `ConfigProvider` and wrap it; don't rip it out.
6. **Follow the repo's conventions**: tabs, single quotes, the existing ESLint config (`npm run lint` must pass), components in `src/components/<kind>/<name>/` with a `.tsx` and `.scss`, `@/` imports.
7. **Licence**: Forge Steel is GPL-3.0 and published under the DRAW STEEL Creator License. Keep `license.md` and the Creator License notice. New dependencies must be GPL-compatible (MIT, Apache-2.0, BSD, OFL for fonts).
8. **Don't touch `src/data/`** (game content) or the classic printable sheet (`classic-sheet/`).
9. **One topic per branch** (`new-ui-<topic>`), merged into `new-ui`. Run `npm run lint` and `npm test` (vitest) before each merge, and add tests for any new logic.

## Setup

- Fork is the working repo; the original is `upstream`, and `main` tracks it so later PRs rebase cleanly.
- `new-ui` is the long-lived branch off `main`; topic branches come off `new-ui`.

## Built

### Switch and theme

- `options.newUI` (and `sidebarCollapsed`), defaulted and backfilled like the other options; a **"Use new UI (preview)"** toggle in Settings; a `?ui=new` / `?ui=classic` link parameter; `data-ui` on `<html>`; `useNewUI()`.
- Self-hosted fonts (Crimson Pro, Barlow Condensed, Cinzel for the wordmark); the classic global font rule scoped away from the new UI; `tokens.scss` re-pointing the `--fs-*` variables and adding the `--nu-*` ones for Vellum (light) and Ink (dark); Ant Design themed through `ConfigProvider`; 16px base so iOS doesn't zoom inputs.

### Shell, toolbar, sheets

- `useLayout()`: compact (< 600px), medium, wide (≥ 1024px).
- Wide: the left Sidebar (shield and wordmark, Heroes, Library with its kinds, Session; Reference, Settings, Warehouse, Collapse). Compact and medium: the header bar and BottomNav (Heroes, Library, Session, More). The classic footer is hidden.
- `PageToolbar` on every page: eyebrow, title, secondary actions, one primary, a ⋯ menu (a bottom sheet of actions on phones).
- `Sheet`: a bottom sheet on compact (grip, swipe down, Back closes it), a 440px side sheet from medium up, a large dialog variant for Reference. It draws its own head (eyebrow, title or a control), scrolling content and pinned foot. A sheet never opens another sheet, except the picker (or a pick's card) for a choice inside it (the respite and conditional features); Back closes the top one.

### Hero sheet

One scrolling page that reads like the printed character sheet (DESIGN.md → "Hero sheet"; mockups `HeroSheet`, `PhoneHeroSheet`, `PhoneSheet*` and friends).

- **Header and vitals.** Desktop: a two-row ledger (portrait, name, identity line, Edit, Sheet | Classic switch, ⋯; then the vitals as divided cells and five characteristic chips with Size, Speed, Disengage, Stability). Phone and tablet: the vitals scroll away with the header and only the current-section bar is pinned. Each vital (Stamina, Recoveries, Victories, the heroic resource, Surges) opens its own sheet with a stepper.
- **Sections**, in the table's order (what's used in play first) on every screen (decided 2026-11-29): Characteristics & resources (phones and tablets; desktop has them in the top bar), Conditions, Skills (read-only, "Show unknown" switch), Abilities (book-style cards in usage groups, each group with a "Standard Maneuvers ⓘ" sheet), Retinue, Equipment & kit, Class features, Ancestry traits & perks, Culture, Career & complication, Titles & treasures, Projects, Other features, Notes and roll modifiers; Retinue and Other features only when the hero has them.
- **Nothing appears twice**; potency shows resolved inside ability text and as a reference on the Surges sheet.
- **Getting around.** Desktop: the notched section rail with scroll-spy. Phone and tablet: the current-section bar and a **Jump** menu. Every layout: **Find** (or `/`) opens the Find sheet (matches per card; picking one scrolls there and highlights it). Find and Jump are in the Quick actions button.
- **Ability sheet**: the card (with Customize and Done, no tabs), "Customized" marked on the card, "Reset to default".
- **Element links** (ancestry, culture, career, class, complication, kit, title) open the **ElementSheet**.

### Hero editor

One continuous scroll in book order, with the hero sheet's navigation (decided 2026-11-26).

- **Sections:** Name & portrait (phones only; the header has it elsewhere), General (sourcebooks and extensions, then the think-about-your-hero questions and notes), Ancestry, Background (parts Culture, Career), Class (Class, then a part per level; levels below the current one with nothing open start collapsed), Complication (optional), Skills & languages, Titles, Treasures, Projects, Customizations.
- **Wide screens** (decided 2026-11-29, after comparing two columns, full width, and a left column): the sheet and the editor are one centered block, the rail and a single content column no wider than `--nu-page-max` (1196px), with the page header, vitals and characteristic chips lined up on the same edges. Prose keeps a readable line length (75ch); the sheet's cards still masonry within the column. Below that width nothing changes.
- Rail and Jump menu show each section's ✓ / ● / ○ mark and open count; pinned headings carry the pick (`ANCESTRY · DWARF ● 2 [Change]`); **Next open choice** in the rail and the Jump menu.
- **Picking is always a dialog** (`PickDialog`: list + ElementView preview, search, Random; a large dialog on desktop, a sheet on phones). Every pick is logged as the classic select dialogs do. Change reopens it.
- Identity in the header: portrait, name edited in place with name suggestions, identity line, folder button.
- `/hero/edit/:id/:page` URLs open the page scrolled to that section or part.
- **Building happens here, not on the sheet** (decided 2026-11-29): the sheet's Edit links jump to the editor's section (Level Up to Class), and the sheet keeps only in-play changes (vitals, conditions, the dice roller, respite). XP, wealth and renown change at the table, so they're steppers in the sheet's Victories panel, not in the editor (as D&D Beyond keeps currency and XP on its sheet).
- **Titles and Treasures** reuse the title and item choice controls with no limit (`count: -1`) over the hero's own titles and inventory; consumables get a quantity stepper; the leveled-item limit warns; free notes for other belongings. **Projects**: project points, then each project as a picked row with its progress (and name and goal when custom), and Start a project (`ChoiceLogic.getProjectOptions`).
- **Conditional features** (the sheet's Other features): a sheet with the kit damage bonus to use, when the hero's kits give different ones, then the toggles and choices made in play (`ConditionalSheet`, on `HeroLogic.getSelectableKitDamageBonuses`).
- **Rules reference**: one dialog for the sidebar's Reference and the sheet's rules links (on their tab): rules topics with search, conditions, skills and languages (the hero's marked), standard abilities (`ReferenceSheet`, on `ReferenceLogic`, which the classic reference uses too).
- **Customizations** (decided 2026-11-29): what the hero has beyond the rules (classic's Customize hero) is building, so it's the editor's last section, not a sheet menu entry. Each one shows what it grants with its fields under it, choices use the choice control, and Add opens a picker of the kinds (`EditCustomizations`, on `CustomizationLogic`, which the classic dialog uses too). A custom ability opens the new ability editor (`AbilityEditor`, on `AbilityEditLogic`, which the classic editor uses too) with its card live beside the form; retainers and companions wait for the monster cards.
- **Sourcebooks first** (decided 2026-11-29): they decide what every later step offers, so they open the General section, with import, and then the extensions aimed at the hero's build (shown only when a sourcebook has some). Each is a summary row whose Change opens the picker in its multi-select mode (`EditSourcebooks`, on `SourcebookLogic` and `HeroLogic.getExtensionTargetIDs`). **Tutorial mode** is a play setting (the group moves through its stages as it learns), so it's in the hero sheet's ⋯ / section menu (`TutorialModeDialog`, on `TutorialLogic`), not the editor.
- **A new hero exists only once it's saved** (decided 2026-12-04): New Hero opens the editor on an unsaved draft (`HeroDraftLogic`, in memory), so nothing reaches the hero list until Save. Leaving untouched discards it silently; leaving with changes asks (Save, Discard hero, Keep editing). Classic still saves a blank hero first.
- **Starting points belong to the editor** (decided 2026-12-04): premade examples fill the draft in for the player to change, rather than being created on the Heroes list (built: a Premade example prompt at the top of General while nothing is picked, and Premade example under the editor's More while the hero is new; `PregenLogic.fillHero` keeps the hero's ID, name, folder, portrait, notes and sourcebooks). To build: Randomize lives in the editor too (built: Randomize under the editor's More, for any hero; a sheet with a Kept / Random lock per part: name, ancestry, culture, career, class, characteristics, complication, choices. What the hero has starts Kept, the complication too since it's optional; a new class brings new characteristics; Choices fills only open ones. `HeroLogic.randomizeHero`, which `createRandomHero` now uses). Each choice already made (from a kept part) also has its own lock in the sheet, Kept by default, so a single choice can be made again (`HeroLogic.getRandomizableChoices`, `FeatureLogic.clearChoice`). The new UI Heroes list no longer offers Random or premades; Party joins its quick actions. Think about your hero and its notes stay in General, since the notes are useful after building.

### Heroes list

The list page on every screen (decided 2026-12-01; the mockups' list-beside-sheet predates the sheet becoming its own page): heroes grouped by folder (named folders, then Unfiled), each a row with its portrait, name and "Level 1 · Dwarf Fury"; on wide screens the rows fill columns. Find (Quick actions, or `/`) lists matching heroes and opens the one picked; New Hero and Import are beside it, the rest under More. A row opens the hero's sheet; its eye hides the hero from the party and new encounters (`isActive`). A folder with two or more shown heroes offers **Party**, also under More: a sheet comparing the party's resources, characteristics, skills, languages and equipment (`HeroList`, `PartySheet`), replacing the classic Party dialog.

### Settings

A page (decided 2026-12-01, over a dialog or a sheet): `#/settings/:category`, the categories beside the chosen one's settings on wide and medium screens, the category list (each with a one-line summary) then a category's own page on phones. Sidebar and More open it; the classic UI keeps its Settings dialog. Every classic option is here, grouped by where it takes effect: Appearance (theme, new UI, data source), Heroes (XP per level), Print & PDF (the classic sheet's page, colour, contrast, contents, standard abilities chosen in the multi-select picker), Director (encounter runner, difficulty, tactical maps, monster builder), Homebrew, Sync (Patreon, the data transfer, the warehouse by hand behind its feature flag, on the shared `WarehouseConnectionLogic`), Advanced (feature flags), Classic UI (the classic interactive view's options). `SettingsPage`; the classic sheet's text contrast is `applySheetTextColor`, shared with the classic screens.

### Building blocks so far

Card (the one card frame), Sheet, Placeholder, Portrait (from the shared `TokenLogic`, as the classic token is), ElementView / ElementSheet, AbilityCard, FeatureCard (including read-only choices), StatTiles, Stepper, ValuePrompt, ConditionIcon, RollMark, rules-text glyphs (potencies and conditions), SectionHead, the scroll-page rail and current-section bar, PickDialog / ElementPicker, FindSheet, SectionJump. Details in DESIGN.md.

## To do

### Hero sheet and editor (placeholders to replace)

1. **Choice controls**: done for every choice type except companion, retainer and summon (they pick monsters; they come with the Library's monster cards), plus characteristics and the Skills & languages section (`ChoiceControl`, `EditCharacteristics`, `EditSkills`, on `ChoiceLogic` and `ChoiceAssignmentLogic`). The respite and conditional features use them for their choices.
2. **Dice roller** (below), for characteristic tests and the ability sheet.
3. **Retinue**: waits for the Library's monster cards.
4. Extension details: the Extensions picker previews an extension's description only; its list of changes comes with the Library.
5. Treasures and projects still to come: customizing an item (imbuements, the classic item editor), importing titles and items from a code, "show usable items only", and turning a finished crafting project into its item.
6. Hero tokens are a party resource: not on the hero sheet (they appear in the dice roller's after-roll cards).
7. The More menu (compact and medium) is still an Ant drawer; make it a Sheet.

### Dice roller

A new roll dialog that reuses `RollModal`'s maths (characteristics, edges and banes, condition warnings), extracted into a pure function in `src/logic/` with tests.

- **Look:** a dark, gold-framed centred dialog in both themes (phone: nearly full screen above the bottom nav; tablet 560px; desktop 600px). A header with the test or ability name and the formula; **two d10s**; the running formula ("2d10 + 2 Reason + 2 Strategy + 2 Edge"); the tier strip with the result highlighted.
- **Modifier cards** (68px tap targets, toggled on with a gold border and fill). Before the roll: Edge (tap again for a double edge), Bane, Assist, Skill (pre-selected when the hero has an applicable skill), Bonus (kit, item, title). After the roll: Hero token reroll (from the party's `heroTokens`), and Surges (power rolls only). Cards start on only when the data says they apply.
- **The result is decided first, then animated.** Never let an animation decide the result. Offer **"Enter physical dice"**.
- Animation is optional and last (three.js, lazy-loaded; `prefers-reduced-motion` skips it). Static dice first.
- The footer's primary button states the outcome: "Apply 5 damage", "Done".
- Mockups: `PhoneRollTest`, `PhoneRollPower`, `DeskRollTest`, `DeskRollPower`, `TabletRollPower`.

### Library

- Wide and medium: the list of groups and elements beside a detail pane (ElementView). Compact: the list as a page, the element as its own page.
- **Monster summary card** in the detail pane: name, level, organisation and role, EV, keyword tags, the five-stat strip, a one-line description, every ability listed (name, type, one-line summary); "View stat block" (a sheet) and "Add to Encounter" (primary). No roll buttons; it's for reading.
- Mockups: `Library`, `LibraryStatSheet`, `PhoneLibrary`.

### Session (encounter runner)

- **Top strip:** Round, Malice (stepper), Victories.
- **Turn order:** grouped Heroes / Director; each row a portrait disc, name, meta, a thin stamina meter and current stamina, with "acting" and "acted" states. Move the inline styles in `encounter-run-panel.tsx` into SCSS.
- **Acting combatant panel:** stamina (tap the number to type), temp stamina, conditions, this turn's actions, notes; "Stat block" opens the monster's sheet, whose abilities have roll buttons. On compact it's a bottom sheet with End Turn in its foot.
- **Director rolls:** the same dice roller, with Malice spends as its after-roll cards.
- Mockups: `Session`, `SessionStatSheet`, `PhoneSession`.

### Polish and upstream

- Check every screen at 390, 834 and 1440px wide, in both themes: tap targets ≥ 44px, contrast ≥ 4.5:1 (3:1 for large text, control edges and icons), visible focus rings, keyboard paths through the sidebar, sheets and dice roller.
- Hover-only popovers switch to click in the new UI.
- Not yet designed, so use the tokens and existing patterns: monster role colours, the tactical map.
- The home page gets its real redesign last.
- **Upstream:** PRs behind `options.newUI`, starting with the switch and theme, which only change the look.

## Open questions

- Should the setting also be offered on first launch (a one-time "Try the new UI" prompt), or only in Settings?
- Should three.js animation ship in the first dice version, or come after the static dialog?
- Does the fork deploy anywhere players use? If so, keep the source public (GPL).
