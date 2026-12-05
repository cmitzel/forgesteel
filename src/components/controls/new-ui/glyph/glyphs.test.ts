import { CommunityGlyph, Glyph, characteristicGlyph, damageTypeGlyph, monsterOrganizationGlyph, monsterRoleGlyph, potencyGlyph, potencyValueGlyph, terrainRoleGlyph } from '@/components/controls/new-ui/glyph/glyphs';
import { describe, expect, it } from 'vitest';
import { Characteristic } from '@/enums/characteristic';
import { DamageType } from '@/enums/damage-type';
import { MonsterOrganizationType } from '@/enums/monster-organization-type';
import { MonsterRoleType } from '@/enums/monster-role-type';
import { TerrainRoleType } from '@/enums/terrain-role-type';

describe('Glyphs', () => {
	it('draws a characteristic as a stat block and as a potency block', () => {
		expect(characteristicGlyph(Characteristic.Might)).toBe('M');
		expect(potencyGlyph(Characteristic.Presence)).toBe('p');
		expect(potencyValueGlyph(0)).toBe(')');
		expect(potencyValueGlyph(6)).toBe('^');
		expect(potencyValueGlyph(7)).toBeNull();
	});

	it('gives every DS Open glyph its own character, except Movement, which reuses the Move Action icon', () => {
		const entries = Object.entries(Glyph).filter(([ key ]) => key !== 'movement');
		expect(new Set(entries.map(([ , char ]) => char)).size).toBe(entries.length);
		expect(Glyph.movement).toBe(Glyph.moveAction);
		expect(Glyph.stability).toBe('q');
		expect(CommunityGlyph.push).toBe('x');
	});

	it('has an icon for every damage type, role, organization and terrain role the fonts draw', () => {
		Object.values(DamageType).filter(t => t !== DamageType.Damage).forEach(t => expect(damageTypeGlyph(t)).not.toBeNull());
		expect(damageTypeGlyph(DamageType.Damage)).toBeNull();
		Object.values(MonsterRoleType).filter(r => r !== MonsterRoleType.NoRole).forEach(r => expect(monsterRoleGlyph(r)).not.toBeNull());
		expect(monsterRoleGlyph(MonsterRoleType.Brute, MonsterOrganizationType.Solo)).toBe('S');
		expect(monsterOrganizationGlyph(MonsterOrganizationType.Minion)).toBe('!');
		expect(monsterOrganizationGlyph(MonsterOrganizationType.Champion)).toBeNull();
		Object.values(TerrainRoleType).forEach(r => expect(terrainRoleGlyph(r)).toBeTruthy());
	});
});
