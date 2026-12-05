import { describe, expect, it } from 'vitest';
import { spendBadgeHTML, withBodyLabel, withRulesGlyphs } from '@/components/controls/new-ui/glyph/glyph-text';

describe('withRulesGlyphs', () => {
	it('draws a potency as its characteristic\'s block joined to its badge', () => {
		expect(withRulesGlyphs('12 damage; `A < 0` grabbed')).toBe('12 damage; <span class="nu-potency" role="img" aria-label="Agility less than 0"><span class="nu-glyph nu-glyph--chip" aria-hidden="true">a)</span></span> grabbed');
		expect(withRulesGlyphs('`P < 6`')).toContain('aria-hidden="true">p^</span>');
		expect(withRulesGlyphs('`M < strong`')).toContain('aria-hidden="true">mz</span>');
		expect(withRulesGlyphs('`R < 7`')).toBe('<span class="nu-potency" role="img" aria-label="Reason less than 7"><span class="nu-glyph nu-glyph--chip" aria-hidden="true">r</span>&thinsp;&lt;&thinsp;7</span>');
	});

	it('puts a condition\'s icon before its name', () => {
		expect(withRulesGlyphs('**dazed** and **Slowed** (save ends)')).toBe('<span class="nu-condition"><span class="nu-condition-icon nu-condition-icon--dazed" aria-hidden="true"></span><b>dazed</b></span> and <span class="nu-condition"><span class="nu-condition-icon nu-condition-icon--slowed" aria-hidden="true"></span><b>Slowed</b></span> (save ends)');
	});

	it('leaves other code and text alone', () => {
		expect(withRulesGlyphs('`code` and M < 2, **Effect:** dazed')).toBe('`code` and M < 2, **Effect:** dazed');
	});

	it('marks an amount of one of the given heroic resources as a chip', () => {
		expect(withRulesGlyphs('You gain 2 focus. Spend 1+ Focus, or focus on it', [ 'Focus' ])).toBe('You gain <span class="nu-resource">2 focus</span>. Spend <span class="nu-resource">1+ Focus</span>, or focus on it');
		expect(withRulesGlyphs('You gain 2 focus.')).toBe('You gain 2 focus.');
		expect(withRulesGlyphs('12 nerves', [ 'Nerve' ])).toBe('12 nerves');
	});

	it('draws a spend as the boxed SPEND badge, read out in words', () => {
		expect(spendBadgeHTML(2, false, 'Focus')).toBe('<span class="nu-spend" role="img" aria-label="Spend 2 Focus"><span class="nu-glyph" aria-hidden="true">( 2:</span></span>');
		expect(spendBadgeHTML(1, true, 'Nerve', false)).toBe('<span class="nu-spend" role="img" aria-label="1 or more Nerve"><span class="nu-glyph" aria-hidden="true">;1+:</span></span>');
	});

	it('puts a damage type\'s icon before it, and forced movement\'s before the push, pull or slide', () => {
		expect(withRulesGlyphs('6 fire damage; Fire is hot')).toBe('6 <span class="nu-damage-type"><span class="nu-glyph nu-glyph--community" aria-hidden="true">D</span>fire</span> damage; Fire is hot');
		expect(withRulesGlyphs('push 3, Vertical slide 2, pull the lever')).toBe('<span class="nu-forced-move"><span class="nu-glyph nu-glyph--community" aria-hidden="true">x</span>push 3</span>, <span class="nu-forced-move"><span class="nu-glyph nu-glyph--community" aria-hidden="true">z</span>Vertical slide 2</span>, pull the lever');
	});

	it('swaps an opening bold Effect, Special or Trigger label for its badge', () => {
		expect(withBodyLabel('**Special:** text')).toBe('<span class="nu-label-badge" role="img" aria-label="Special:"><span class="nu-glyph" aria-hidden="true">~</span></span> text');
		expect(withBodyLabel('**Persist:** text')).toBe('**Persist:** text');
	});
});
