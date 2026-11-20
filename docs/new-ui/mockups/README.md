# Mockups

Static HTML exports of the new-UI design canvas. Open any file in a browser; links between them work. They show the target layout and values. Copy the structure and tokens, not the markup (it's inline-styled design output, not app code). Most render in the Vellum theme, the hero-sheet pages in Ink; both themes' values are in `../tokens.json`. Glyphs load from `src/assets/fonts/ds-glyphs`, so open the files from inside the repo. Numbers like current stamina, Malice and dice results are illustrative. Hero and monster stats come from Forge Steel's own data (pregens, Goblin Ambush, Undead).

| File | Screen | Plan phase |
| --- | --- | --- |
| `HeroSheet.html` | **Hero sheet, desktop (current design)**: ledger top bar that shrinks on scroll (scroll the page), notched section rail, ◇ dividers, book-style ability cards with Draw Steel glyphs | 6 |
| `TopBarAnim.html` / `TopBarAnimCompact.html` | The hero top bar on its own: expanded (scroll it) and already compact | 6 |
| `DeskSheetStamina.html` / `DeskSheetConditions.html` | Desktop side sheets opened from the vitals boxes | 5, 6 |
| `PhoneHeroSheet.html` | **Hero sheet, phone (current design)**: header with 3×2 vitals, current-section bar, Jump button | 6 |
| `PhoneHeroMenu.html` | Phone section menu (opened by Jump or the section bar) | 6 |
| `PhoneSheetStamina` / `Recoveries` / `Victories` / `Focus` / `Conditions` / `Surges` `.html` | Phone bottom sheets, one per vital | 6 |
| `PhoneHeroOverflow.html` / `PhoneHeroFind.html` | Phone ⋯ menu (Edit hero, Find on page) and the find bar in use | 6 |
| `Heroes.html` / `HeroesCollapsed.html` | Desktop shell: sidebar expanded / collapsed, page toolbar, hero list. *The hero detail on the right is the old tabbed design: use `HeroSheet.html` for it.* | 3, 4 |
| `Library.html` / `LibraryCollapsed.html` | Library → Monsters: groups, Undead table, Ghoul summary card listing every ability | 3, 8 |
| `Session.html` / `SessionCollapsed.html` | Encounter runner: round/Malice/Victories strip, turn order, acting combatant panel | 9 |
| `HeroesAbilitySheet.html` | Side sheet: ability details | 5 |
| `SessionStatSheet.html` | Side sheet: monster stat block from the turn order (abilities have roll buttons) | 5, 9 |
| `LibraryStatSheet.html` | Side sheet: full stat block from the Library (no roll buttons) | 5, 8 |
| `PhoneHeroes.html` | Phone: hero list, bottom nav, the one place a floating "New Hero" button is used | 3 |
| `PhoneAbilitySheet.html` | Phone bottom sheet: ability details | 5 |
| `PhoneLibrary.html` | Phone: Undead list | 8 |
| `PhoneSession.html` | Phone: turn order with the acting combatant in a bottom sheet | 9 |
| `PhoneRollTest.html` / `PhoneRollPower.html` | Dice dialog, phone: a test before rolling; a power roll after rolling | 7 |
| `DeskRollTest.html` / `DeskRollPower.html` | Dice dialog, desktop | 7 |
| `TabletHeroes.html` | Tablet portrait (834px): header bar + bottom nav, list beside sheet (*hero detail is the old design*) | 3 |
| `TabletRollPower.html` | Dice dialog, tablet | 7 |

The hero-sheet mockups are frozen at their starting values (no conditions active, stamina full). In the design canvas they're interactive.

The dice drawn here are static SVG, the fallback and first version. Plan Phase 7 covers the optional three.js animation.
