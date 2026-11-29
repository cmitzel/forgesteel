import { Characteristic } from '@/enums/characteristic';

import './glyph.scss';

// The Draw Steel Glyphs letter for a characteristic's block (m a r i p)
export const characteristicGlyph = (ch: Characteristic) => ch.charAt(0).toLowerCase();

/**
 * A characteristic drawn as its glyph block, alone or with its name beside it ("Agility"), like a condition's icon.
 * Alone, it's read out as the characteristic's name.
 */
export const CharacteristicMark = (props: { characteristic: Characteristic, withName?: boolean }) => (
	<span className='nu-char-mark'>
		<span
			className='nu-glyph nu-glyph--chip'
			role={props.withName ? undefined : 'img'}
			aria-label={props.withName ? undefined : props.characteristic}
			aria-hidden={props.withName ? true : undefined}
		>
			{characteristicGlyph(props.characteristic)}
		</span>
		{props.withName ? <span className='nu-char-mark-name'>{props.characteristic}</span> : null}
	</span>
);
