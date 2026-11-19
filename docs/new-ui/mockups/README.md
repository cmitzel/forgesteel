# Mockups

Static HTML exports of the new-UI design canvas. Open any file in a browser; links between them work. They show the target layout and values. Copy the structure and tokens, not the markup (it's inline-styled design output, not app code). They render in the Vellum theme; the Ink values are in `../tokens.json`. Numbers like current stamina, Malice and dice results are illustrative. Hero and monster stats come from Forge Steel's own data (pregens, Goblin Ambush, Undead).

| File | Screen | Plan phase |
| --- | --- | --- |
| `Heroes.html` | Desktop, sidebar expanded: hero list beside hero sheet, page toolbar | 3, 4, 6 |
| `HeroesCollapsed.html` | Same, sidebar collapsed to the icon rail | 3 |
| `Library.html` / `LibraryCollapsed.html` | Library → Monsters: groups, Undead table, Ghoul summary card listing every ability | 3, 8 |
| `Session.html` / `SessionCollapsed.html` | Encounter runner: round/Malice/Victories strip, turn order, acting combatant panel | 9 |
| `HeroesAbilitySheet.html` | Side sheet: ability details | 5 |
| `SessionStatSheet.html` | Side sheet: monster stat block from the turn order (abilities have roll buttons) | 5, 9 |
| `LibraryStatSheet.html` | Side sheet: full stat block from the Library (no roll buttons) | 5, 8 |
| `PhoneHeroes.html` | Phone: hero list, bottom nav, the one place a floating "New Hero" button is used | 3 |
| `PhoneHeroSheet.html` | Phone: hero sheet with tap-to-roll characteristic tiles and roll buttons | 6 |
| `PhoneAbilitySheet.html` | Phone bottom sheet: ability details | 5 |
| `PhoneLibrary.html` | Phone: Undead list | 8 |
| `PhoneSession.html` | Phone: turn order with the acting combatant in a bottom sheet | 9 |
| `PhoneRollTest.html` | Dice dialog, phone, a characteristic test before rolling (edge/bane/assist/skill/bonus cards) | 7 |
| `PhoneRollPower.html` | Dice dialog, phone, a power roll after rolling (hero token reroll, surges, tier strip) | 7 |
| `DeskRollTest.html` / `DeskRollPower.html` | Dice dialog, desktop | 7 |
| `TabletHeroes.html` | Tablet portrait (834px): header bar + bottom nav, list beside sheet | 3 |
| `TabletRollPower.html` | Dice dialog, tablet | 7 |

The dice drawn here are static SVG, the fallback and first version. Plan Phase 7 covers the optional three.js animation.
