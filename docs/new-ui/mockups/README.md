# Mockups

Static HTML exports of the new-UI design canvas. Open any file in a browser; links between them work. They show the target layout and values. Copy the structure and tokens, not the markup (it's inline-styled design output, not app code). Most render in the Vellum theme, the hero-sheet pages in Ink; both themes' values are in `../tokens.json`. Glyphs load from `src/assets/fonts/ds-glyphs`, so open the files from inside the repo. Numbers like current stamina, Malice and dice results are illustrative. Hero and monster stats come from Forge Steel's own data (pregens, Goblin Ambush, Undead).

| File | Screen |
| --- | --- |
| `HeroSheet.html` | **Hero sheet, desktop (current design)**: ledger top bar that shrinks on scroll (scroll the page), notched section rail, ◇ dividers, book-style ability cards with Draw Steel glyphs |
| `TopBarAnim.html` / `TopBarAnimCompact.html` | The hero top bar on its own: expanded (scroll it) and already compact |
| `DeskSheetStamina.html` / `DeskSheetConditions.html` | Desktop side sheets opened from the vitals boxes |
| `PhoneHeroSheet.html` | **Hero sheet, phone (current design)**: header with 3×2 vitals, current-section bar, Jump button |
| `PhoneHeroMenu.html` | Phone section menu (opened by Jump or the section bar) |
| `PhoneSheetStamina` / `Recoveries` / `Victories` / `Focus` / `Conditions` / `Surges` `.html` | Phone bottom sheets, one per vital |
| `PhoneHeroOverflow.html` / `PhoneHeroFind.html` | Phone ⋯ menu (Edit hero, Find on page) and the find bar in use |
| `Heroes.html` / `HeroesCollapsed.html` | Desktop shell: sidebar expanded / collapsed, page toolbar, hero list. *The hero detail on the right is the old tabbed design: use `HeroSheet.html` for it.* |
| `Library.html` / `LibraryCollapsed.html` | Library → Monsters: groups, Undead table, Ghoul summary card listing every ability |
| `Session.html` / `SessionCollapsed.html` | Encounter runner: round/Malice/Victories strip, turn order, acting combatant panel |
| `HeroesAbilitySheet.html` | Side sheet: ability details |
| `SessionStatSheet.html` | Side sheet: monster stat block from the turn order (abilities have roll buttons) |
| `LibraryStatSheet.html` | Side sheet: full stat block from the Library (no roll buttons) |
| `PhoneHeroes.html` | Phone: hero list, bottom nav, a floating "New Hero" button (now the Quick actions button on every page: DESIGN.md → Quick actions) |
| `PhoneAbilitySheet.html` | Phone bottom sheet: ability details |
| `PhoneLibrary.html` | Phone: Undead list |
| `PhoneSession.html` | Phone: turn order with the acting combatant in a bottom sheet |
| `PhoneRollTest.html` / `PhoneRollPower.html` | Dice dialog, phone: a test before rolling; a power roll after rolling |
| `DeskRollTest.html` / `DeskRollPower.html` | Dice dialog, desktop |
| `TabletHeroes.html` | Tablet portrait (834px): header bar + bottom nav, list beside sheet (*hero detail is the old design*) |
| `TabletRollPower.html` | Dice dialog, tablet |

The hero-sheet mockups are frozen at their starting values (no conditions active, stamina full). In the design canvas they're interactive.

The dice drawn here are static SVG, the fallback and first version. PLAN.md → Dice roller covers the optional three.js animation.
