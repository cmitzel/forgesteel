import { describe, expect, it } from 'vitest';
import { withRulesGlyphs } from '@/components/controls/new-ui/glyph/glyph-text';

describe('withRulesGlyphs', () => {
	it('draws a potency with its characteristic\'s glyph', () => {
		expect(withRulesGlyphs('12 damage; `A < 0` grabbed')).toBe('12 damage; <span class="nu-potency"><span class="nu-char-mark"><span class="nu-glyph nu-glyph--chip" role="img" aria-label="Agility">a</span></span>&thinsp;&lt;&thinsp;0</span> grabbed');
	});

	it('puts a condition\'s icon before its name', () => {
		expect(withRulesGlyphs('**dazed** and **Slowed** (save ends)')).toBe('<span class="nu-condition"><span class="nu-condition-icon nu-condition-icon--dazed" aria-hidden="true"></span><b>dazed</b></span> and <span class="nu-condition"><span class="nu-condition-icon nu-condition-icon--slowed" aria-hidden="true"></span><b>Slowed</b></span> (save ends)');
	});

	it('leaves other code and text alone', () => {
		expect(withRulesGlyphs('`code` and M < 2, **Effect:** dazed')).toBe('`code` and M < 2, **Effect:** dazed');
	});
});
