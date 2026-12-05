import { describe, expect, test } from 'vitest';
import { FactoryLogic } from '@/logic/factory-logic';
import { HeroDraftLogic } from '@/logic/hero-draft-logic';

describe('HeroDraftLogic', () => {
	test('holds a new hero until it is discarded', () => {
		const hero = FactoryLogic.createHero();
		expect(HeroDraftLogic.isDraft(hero.id)).toBe(false);
		expect(HeroDraftLogic.get(hero.id)).toBeNull();

		HeroDraftLogic.add(hero);
		expect(HeroDraftLogic.isDraft(hero.id)).toBe(true);
		expect(HeroDraftLogic.get(hero.id)).toBe(hero);

		HeroDraftLogic.discard(hero.id);
		expect(HeroDraftLogic.isDraft(hero.id)).toBe(false);
		expect(HeroDraftLogic.get(hero.id)).toBeNull();
	});

	test('ignores a missing ID', () => {
		expect(HeroDraftLogic.get(undefined)).toBeNull();
		expect(HeroDraftLogic.isDraft(undefined)).toBe(false);
		expect(() => HeroDraftLogic.discard(undefined)).not.toThrow();
	});
});
