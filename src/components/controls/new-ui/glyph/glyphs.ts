import { AbilityDistance, AbilityType } from '@/models/ability';
import { AbilityDistanceType } from '@/enums/ability-distance-type';
import { AbilityUsage } from '@/enums/ability-usage';
import { Characteristic } from '@/enums/characteristic';
import { DamageType } from '@/enums/damage-type';
import { MonsterOrganizationType } from '@/enums/monster-organization-type';
import { MonsterRoleType } from '@/enums/monster-role-type';
import { TerrainRoleType } from '@/enums/terrain-role-type';

/**
 * The new UI's glyph font: DS Open Glyphs 2.0 by MrMattDollar (CC BY-SA 4.0, src/assets/fonts/ds-open-glyphs), drawn
 * with the `nu-glyph` class. Every glyph the new UI draws is named here, so no component writes a font character
 * itself and the font can change in one place. The classic UI keeps MCDM's Draw Steel Glyphs, which maps characters
 * differently.
 *
 * What DS Open lacks comes from Jonas Tintenseher's DS Community Glyphs (CC BY-SA 4.0, src/assets/fonts/ds-community-glyphs):
 * draw those with `nu-glyph nu-glyph--community` (CommunityGlyph, damageTypeGlyph) or `nu-glyph nu-glyph--monsters`
 * (monsterRoleGlyph, monsterOrganizationGlyph, terrainRoleGlyph).
 *
 * Characters are as the fonts draw them (checked against the font files; DS Open's printed key labels Stability `P`,
 * but the font has it on `q`).
 */
export const Glyph = {
	// Power roll tiers, as outlined badges (≤11, 12-16, 17+), and a critical success
	tier1: '[',
	tier2: ']',
	tier3: '\\',
	critical: '/',
	// The same badges filled
	tier1Filled: '{',
	tier2Filled: '}',
	tier3Filled: '|',

	// Ability types
	mainAction: 'O',
	noAction: 'o',
	maneuver: 'N',
	freeManeuver: 'n',
	moveAction: 'V',
	freeMove: 'v',
	triggeredAction: 'G',
	freeTriggered: 'g',

	// Ability info
	keywords: 'K',
	distance: 'D',
	target: 'T',
	targetAlt: 't',
	meleeDistance: '<',
	rangedDistance: '>',
	meleeOrRanged: '=',
	charge: '\'',
	self: 's',
	area: 'C',
	burst: 'u',
	villainAction: 'l',
	uniqueDistance: 'U',
	triggeredAbility: 'W',
	activation: 'w',

	// Ability body labels, as boxed words
	triggerLabel: '&',
	effectLabel: '*',
	specialLabel: '~',
	spendLabel: '(',
	maliceLabel: '_',

	// Stats
	size: 'Q',
	speed: '`',
	stamina: 'h',
	stability: 'q',
	freeStrike: 'f',
	movement: 'V',
	damageImmunity: 'j',
	damageWeakness: 'J',
	withCaptain: '"',
	trait: 'c',

	// Resources and roll modifiers
	recovery: 'H',
	surge: 'S',
	edge: 'e',
	doubleEdge: 'E',
	bane: 'b',
	doubleBane: 'B',
	dice: 'd',

	// Potency by strength
	potencyWeak: 'x',
	potencyAverage: 'y',
	potencyStrong: 'z',

	// Treasures and projects
	prerequisites: 'k',
	projectSource: 'L',
	projectGoal: 'F'
} as const;

// A characteristic's block as a stat (M A R I P): chips, tiles
export const characteristicGlyph = (ch: Characteristic) => ch.charAt(0).toUpperCase();

// A characteristic's block as a potency (m a r i p), the narrower block the book puts before "< 2"
export const potencyGlyph = (ch: Characteristic) => ch.charAt(0).toLowerCase();

// A potency badge with its value built in ("<0" to "<6"), when the value is 0 to 6
export const potencyValueGlyph = (value: number) => ')!@#$%^'.charAt(value) || null;

// An ability's action type: main action, maneuver, move or triggered action (each with its "free" form), no action,
// villain action, free strike. Others (a time such as "Outlet", champion actions) have none
export const abilityTypeGlyph = (type: AbilityType) => {
	switch (type.usage) {
		case AbilityUsage.MainAction:
			return Glyph.mainAction;
		case AbilityUsage.Maneuver:
			return type.free ? Glyph.freeManeuver : Glyph.maneuver;
		case AbilityUsage.Move:
			return type.free ? Glyph.freeMove : Glyph.moveAction;
		case AbilityUsage.Trigger:
			return type.free ? Glyph.freeTriggered : Glyph.triggeredAction;
		case AbilityUsage.NoAction:
			return Glyph.noAction;
		case AbilityUsage.VillainAction:
			return Glyph.villainAction;
		case AbilityUsage.FreeStrike:
			return Glyph.freeStrike;
		default:
			return null;
	}
};

// An ability's distance by kind: melee (sword), ranged (bow), melee or ranged, self, area (cube, line, wall), aura or
// burst, and the plain ruler for anything else (special distances)
export const distanceGlyph = (distances: AbilityDistance[]) => {
	const types = distances.map(d => d.type);
	if (types.includes(AbilityDistanceType.Melee) && types.includes(AbilityDistanceType.Ranged)) {
		return Glyph.meleeOrRanged;
	}
	switch (types[0]) {
		case AbilityDistanceType.Melee:
			return Glyph.meleeDistance;
		case AbilityDistanceType.Ranged:
		case AbilityDistanceType.Summoner:
			return Glyph.rangedDistance;
		case AbilityDistanceType.Self:
			return Glyph.self;
		case AbilityDistanceType.Cube:
		case AbilityDistanceType.Line:
		case AbilityDistanceType.Wall:
			return Glyph.area;
		case AbilityDistanceType.Aura:
		case AbilityDistanceType.Burst:
			return Glyph.burst;
		default:
			return Glyph.distance;
	}
};

// A spend as one boxed badge: "SPEND 2", "SPEND 1+" (Spend 1 or more), or the amount alone ("2") after a name of the
// ability's own, such as "Persist". The font's space, digits and + continue the box that `(` or `;` opens and `:` closes
export const spendGlyph = (value: number, repeatable: boolean, withWord = true) =>
	`${withWord ? '( ' : ';'}${value}${repeatable ? '+' : ''}:`;

// DS Community Glyphs+ (class nu-glyph--community)
export const CommunityGlyph = {
	forcedMove: 'w',
	push: 'x',
	pull: 'y',
	slide: 'z',
	malice: '`',
	// A pair of d10s, for rolling
	dice: 'P'
} as const;

const damageTypes: Partial<Record<DamageType, string>> = {
	[DamageType.Acid]: 'A',
	[DamageType.Cold]: 'B',
	[DamageType.Corruption]: 'C',
	[DamageType.Fire]: 'D',
	[DamageType.Holy]: 'E',
	[DamageType.Lightning]: 'F',
	[DamageType.Poison]: 'G',
	[DamageType.Psychic]: 'H',
	[DamageType.Sonic]: 'I'
};

// A damage type's icon (DS Community Glyphs+, class nu-glyph--community), by the type or its name in any case;
// untyped damage, and anything else, has none
export const damageTypeGlyph = (type: DamageType | string) => {
	const key = Object.values(DamageType).find(t => t.toLowerCase() === type.toLowerCase());
	return key ? damageTypes[key] ?? null : null;
};

// DS Community Glyphs Monsters (class nu-glyph--monsters)
const roles: Partial<Record<MonsterRoleType, string>> = {
	[MonsterRoleType.Ambusher]: 'A',
	[MonsterRoleType.Artillery]: 'R',
	[MonsterRoleType.Brute]: 'B',
	[MonsterRoleType.Controller]: 'C',
	[MonsterRoleType.Defender]: 'D',
	[MonsterRoleType.Harrier]: 'H',
	[MonsterRoleType.Hexer]: 'X',
	[MonsterRoleType.Mount]: 'M',
	[MonsterRoleType.Support]: 'U'
};

// Organizations as pips, more for a bigger threat
const organizations: Partial<Record<MonsterOrganizationType, string>> = {
	[MonsterOrganizationType.Minion]: '!',
	[MonsterOrganizationType.Horde]: '@',
	[MonsterOrganizationType.Platoon]: '#',
	[MonsterOrganizationType.Elite]: '$',
	[MonsterOrganizationType.Leader]: '%',
	[MonsterOrganizationType.Solo]: '^',
	[MonsterOrganizationType.Retainer]: '&'
};

const terrainRoles: Record<TerrainRoleType, string> = {
	[TerrainRoleType.Fortification]: 'F',
	[TerrainRoleType.Hazard]: 'Z',
	[TerrainRoleType.Relic]: 'E',
	[TerrainRoleType.SiegeEngine]: 'G',
	[TerrainRoleType.Trap]: 'P',
	[TerrainRoleType.Trigger]: 'T'
};

// A monster role's icon. Leaders and solos have an icon of their own among the roles, used in place of their role's
export const monsterRoleGlyph = (role: MonsterRoleType, organization?: MonsterOrganizationType) => {
	if (organization === MonsterOrganizationType.Leader) {
		return 'L';
	}
	if (organization === MonsterOrganizationType.Solo) {
		return 'S';
	}
	return roles[role] ?? null;
};

// A monster organization's mark
export const monsterOrganizationGlyph = (organization: MonsterOrganizationType) => organizations[organization] ?? null;

// A dynamic terrain object's role icon
export const terrainRoleGlyph = (role: TerrainRoleType) => terrainRoles[role];
