import { Characteristic } from '@/enums/characteristic';
import { ConditionType } from '@/enums/condition-type';
import { characteristicGlyph } from '@/components/controls/new-ui/glyph/characteristic-mark';

// The characteristic a potency's letter stands for
const characteristics = [ Characteristic.Might, Characteristic.Agility, Characteristic.Reason, Characteristic.Intuition, Characteristic.Presence ];

// The same markup as CharacteristicMark (glyph alone), as HTML for rules text
const characteristicMark = (letter: string) => {
	const ch = characteristics.find(c => characteristicGlyph(c) === letter.toLowerCase());
	return `<span class="nu-char-mark"><span class="nu-glyph nu-glyph--chip" role="img" aria-label="${ch ?? letter.toUpperCase()}">${letter.toLowerCase()}</span></span>`;
};

// Conditions with an icon (not Custom / Quick), as AbilityLogic.getTextEffect bolds them
const conditions = Object.values(ConditionType).filter(c => (c !== ConditionType.Custom) && (c !== ConditionType.Quick));
const conditionPattern = new RegExp(`\\*\\*(${conditions.join('|')})\\*\\*`, 'gi');

/**
 * The new UI's touches on shared rules text, which AbilityLogic.getTextEffect marks up for the classic UI:
 * - a potency such as `A < 2` (marked as code) becomes the characteristic's glyph block followed by "< 2", as the
 *   book prints it
 * - a condition such as **dazed** (bolded) gets its icon before it, as the card's warnings show them
 * The result is markdown with a little inline HTML, for the Markdown component.
 */
export const withRulesGlyphs = (markdown: string) => markdown
	.replace(
		/`([MARIP])\s*<\s*([^`]+)`/gi,
		(_match, characteristic: string, value: string) =>
			`<span class="nu-potency">${characteristicMark(characteristic)}&thinsp;&lt;&thinsp;${value.trim()}</span>`
	)
	.replace(
		conditionPattern,
		(_match, name: string) =>
			`<span class="nu-condition"><span class="nu-condition-icon nu-condition-icon--${name.toLowerCase()}" aria-hidden="true"></span><b>${name}</b></span>`
	);
