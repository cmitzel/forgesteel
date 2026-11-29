import { TokenInfo } from '@/logic/token-logic';

import './portrait.scss';

interface Props {
	token: TokenInfo;
	// Diameter in px
	size: number;
}

/**
 * A creature's round portrait in the new UI: its picture, or else its monogram on the chrome colour, with a gold edge
 * (a monster's in its role colour when the Session work styles roles). Defeated is greyed out. Decorative: the name is
 * always written beside it, so it's hidden from screen readers.
 */
export const Portrait = (props: Props) => {
	const className = [ 'nu-portrait', `nu-portrait--${props.token.kind}`, props.token.defeated ? 'nu-portrait--defeated' : '' ].filter(c => !!c).join(' ');
	return (
		<span
			className={className}
			aria-hidden='true'
			style={{ width: props.size, height: props.size, fontSize: Math.round(props.size * 0.36) }}
		>
			{props.token.picture ? <img src={props.token.picture} alt='' /> : props.token.monogram}
		</span>
	);
};
