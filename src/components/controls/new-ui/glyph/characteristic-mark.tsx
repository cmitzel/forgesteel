import { Characteristic } from '@/enums/characteristic';
import { characteristicGlyph } from '@/components/controls/new-ui/glyph/glyphs';

import './glyph.scss';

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
