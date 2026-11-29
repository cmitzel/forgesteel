import { RollModifierType } from '@/enums/roll-modifier-type';

import './roll-mark.scss';

/**
 * Marks a roll that some feature gives an edge or bane: ▲ edge, ▲▲ double edge, ▼ bane, ▼▼ double bane, and a
 * trailing + when there's more than one modifier. Decorative; the text around it says what it means.
 */
export const RollMark = (props: { modifier: RollModifierType, multiple?: boolean }) => {
	const edge = [ RollModifierType.Edge, RollModifierType.DoubleEdge ].includes(props.modifier);
	const double = [ RollModifierType.DoubleEdge, RollModifierType.DoubleBane ].includes(props.modifier);
	const mark = edge ? '▲' : '▼';

	return (
		<span className={edge ? 'nu-roll-mark nu-roll-mark--edge' : 'nu-roll-mark nu-roll-mark--bane'} title={props.multiple ? `${props.modifier} and more` : props.modifier}>
			{double ? mark + mark : mark}
			{props.multiple ? '+' : null}
		</span>
	);
};
