import { CommunityGlyph, Glyph, damageTypeGlyph, potencyGlyph, potencyValueGlyph, spendGlyph } from '@/components/controls/new-ui/glyph/glyphs';
import { AbilityLogic } from '@/logic/ability-logic';
import { Characteristic } from '@/enums/characteristic';
import { ConditionType } from '@/enums/condition-type';
import { DamageType } from '@/enums/damage-type';
import { Hero } from '@/models/hero';
import { HeroLogic } from '@/logic/hero-logic';

// The characteristic a potency's letter stands for
const characteristics = [ Characteristic.Might, Characteristic.Agility, Characteristic.Reason, Characteristic.Intuition, Characteristic.Presence ];

// The potency badge for a value: <0 to <6, or <WEAK, <AVERAGE, <STRONG when no hero has resolved it
const potencyValue = (value: string) => {
	switch (value.toLowerCase()) {
		case 'weak':
			return Glyph.potencyWeak;
		case 'average':
		case 'avg':
			return Glyph.potencyAverage;
		case 'strong':
			return Glyph.potencyStrong;
	}
	return /^\d$/.test(value) ? potencyValueGlyph(Number.parseInt(value)) : null;
};

// A potency as the book prints it: the characteristic's potency block joined to its "< N" badge, read out as words
// ("Presence less than 0"). A value with no badge (below 0, above 6) keeps "< N" as text after the block
const potencyMark = (letter: string, value: string) => {
	const ch = characteristics.find(c => potencyGlyph(c) === letter.toLowerCase());
	const block = ch ? potencyGlyph(ch) : letter.toLowerCase();
	const label = `${ch ?? letter.toUpperCase()} less than ${value}`;
	const badge = potencyValue(value);
	return badge ?
		`<span class="nu-potency" role="img" aria-label="${label}"><span class="nu-glyph nu-glyph--chip" aria-hidden="true">${block}${badge}</span></span>`
		:
		`<span class="nu-potency" role="img" aria-label="${label}"><span class="nu-glyph nu-glyph--chip" aria-hidden="true">${block}</span>&thinsp;&lt;&thinsp;${value}</span>`;
};

// Conditions with an icon (not Custom / Quick), as AbilityLogic.getTextEffect bolds them
const conditions = Object.values(ConditionType).filter(c => (c !== ConditionType.Custom) && (c !== ConditionType.Quick));
const conditionPattern = new RegExp(`\\*\\*(${conditions.join('|')})\\*\\*`, 'gi');

// A heroic resource amount ("1+ Nerve", "3 Focus") as a small chip, as HTML for rules text (the ability card's cost uses the same class)
export const resourceChipHTML = (text: string) => `<span class="nu-resource">${text}</span>`;

// A spend badge ("SPEND 2", or "2" after a name of its own) as HTML for rules text, read out in words ("Spend 2 Focus")
export const spendBadgeHTML = (value: number, repeatable: boolean, resourceName: string, withWord = true) => {
	const label = `${withWord ? 'Spend ' : ''}${value}${repeatable ? ' or more' : ''} ${resourceName}`.trim();
	return `<span class="nu-spend" role="img" aria-label="${label}"><span class="nu-glyph" aria-hidden="true">${spendGlyph(value, repeatable, withWord)}</span></span>`;
};

// A typed damage ("6 fire damage") gets its type's icon before the type: DS Community Glyphs+
const damageTypes = Object.values(DamageType).filter(t => t !== DamageType.Damage);
const damagePattern = new RegExp(`\\b(${damageTypes.join('|')})(?= damage\\b)`, 'gi');
const withDamageTypes = (markdown: string) => markdown.replace(damagePattern, (_match, name: string) => {
	return `<span class="nu-damage-type"><span class="nu-glyph nu-glyph--community" aria-hidden="true">${damageTypeGlyph(name)}</span>${name}</span>`;
});

// Forced movement with its distance ("push 3", "vertical slide 2", "pulls 1") gets the push, pull or slide icon before it
const forcedMoves: Record<string, string> = { push: CommunityGlyph.push, pull: CommunityGlyph.pull, slide: CommunityGlyph.slide };
const withForcedMovement = (markdown: string) => markdown.replace(
	/\b((?:vertical )?(push|pull|slide)(?:es|s)? \d+)\b/gi,
	(_match, text: string, kind: string) =>
		`<span class="nu-forced-move"><span class="nu-glyph nu-glyph--community" aria-hidden="true">${forcedMoves[kind.toLowerCase()]}</span>${text}</span>`
);

// The book's boxed ability-body labels: TRIGGER, EFFECT, SPECIAL
const bodyLabels: Record<string, string> = { trigger: Glyph.triggerLabel, effect: Glyph.effectLabel, special: Glyph.specialLabel };

// A body label badge as HTML for rules text, read out as the word ("Effect:"); null for any other label
export const bodyLabelHTML = (label: string) => {
	const glyph = bodyLabels[label.trim().toLowerCase()];
	return glyph ? `<span class="nu-label-badge" role="img" aria-label="${label.trim()}:"><span class="nu-glyph" aria-hidden="true">${glyph}</span></span>` : null;
};

// Text that opens with a bold "**Effect:**", "**Special:**" or "**Trigger:**" gets the badge in its place
export const withBodyLabel = (markdown: string) => markdown.replace(
	/^(\s*)\*\*(Trigger|Effect|Special):?\*\*:?/i,
	(match, space: string, label: string) => `${space}${bodyLabelHTML(label) ?? match}`
);

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// "2 focus", "1+ nerve": a number (with + for "or more") then the resource's name as a whole word
const withResources = (markdown: string, resources: string[]) => {
	const names = resources.filter(r => r.trim()).map(r => escapeRegExp(r.trim()));
	if (names.length === 0) {
		return markdown;
	}
	const pattern = new RegExp(`\\b(\\d+\\+?) (${names.join('|')})\\b`, 'gi');
	return markdown.replace(pattern, (_match, amount: string, name: string) => resourceChipHTML(`${amount} ${name}`));
};

/**
 * The new UI's touches on shared rules text, which AbilityLogic.getTextEffect marks up for the classic UI:
 * - a potency such as `A < 2` (marked as code) becomes the characteristic's potency block joined to its "< 2" badge,
 *   as the book prints it
 * - a condition such as **dazed** (bolded) gets its icon before it, as the card's warnings show them
 * - an amount of one of the given heroic resources, such as "gain 2 focus", becomes a resource chip
 * - a damage type before "damage" ("6 fire damage") and forced movement with a distance ("push 3") get their icons
 * The result is markdown with a little inline HTML, for the Markdown component.
 */
export const withRulesGlyphs = (markdown: string, resources: string[] = []) => withResources(withForcedMovement(withDamageTypes(markdown)), resources)
	.replace(
		/`([MARIP])\s*<\s*([^`]+)`/gi,
		(_match, characteristic: string, value: string) => potencyMark(characteristic, value.trim())
	)
	.replace(
		conditionPattern,
		(_match, name: string) =>
			`<span class="nu-condition"><span class="nu-condition-icon nu-condition-icon--${name.toLowerCase()}" aria-hidden="true"></span><b>${name}</b></span>`
	);

// A hero's rules text as the new UI shows it: the hero's numbers worked in (AbilityLogic.getTextEffect), then the
// glyphs above, with the hero's own heroic resources as chips
export const heroRulesText = (text: string, hero?: Hero) =>
	withRulesGlyphs(AbilityLogic.getTextEffect(text, hero), hero ? HeroLogic.getHeroicResources(hero).map(r => r.name) : []);
