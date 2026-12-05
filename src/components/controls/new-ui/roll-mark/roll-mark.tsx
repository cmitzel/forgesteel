import { Glyph } from '@/components/controls/new-ui/glyph/glyphs';
import { RollModifierType } from '@/enums/roll-modifier-type';

import '@/components/controls/new-ui/glyph/glyph.scss';
import './roll-mark.scss';

const glyphs: Record<RollModifierType, string> = {
	[RollModifierType.Edge]: Glyph.edge,
	[RollModifierType.DoubleEdge]: Glyph.doubleEdge,
	[RollModifierType.Bane]: Glyph.bane,
	[RollModifierType.DoubleBane]: Glyph.doubleBane
};

/**
 * Marks a roll that some feature gives an edge or bane, with the book's edge, double edge, bane and double bane glyphs
 * (glyphs.ts), and a trailing + when there's more than one modifier. Decorative; the text around it says what it means.
 */
export const RollMark = (props: { modifier: RollModifierType, multiple?: boolean }) => {
	const edge = [ RollModifierType.Edge, RollModifierType.DoubleEdge ].includes(props.modifier);

	return (
		<span className={edge ? 'nu-roll-mark nu-roll-mark--edge' : 'nu-roll-mark nu-roll-mark--bane'} title={props.multiple ? `${props.modifier} and more` : props.modifier}>
			<span className='nu-glyph'>{glyphs[props.modifier]}</span>
			{props.multiple ? '+' : null}
		</span>
	);
};
