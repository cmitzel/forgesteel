import './glyph.scss';

interface Props {
	// The character, from glyphs.ts
	glyph: string;
	// Which font draws it: DS Open (the default), DS Community Glyphs+, or DS Community Glyphs Monsters
	font?: 'open' | 'community' | 'monsters';
	// Read out in its place; without one it's decorative, for when the text beside it already says it
	label?: string;
	className?: string;
}

/**
 * One glyph from the new UI's glyph fonts (glyphs.ts), as an icon.
 */
export const GlyphIcon = (props: Props) => {
	const className = [ 'nu-glyph', props.font && (props.font !== 'open') ? `nu-glyph--${props.font}` : '', props.className ?? '' ].filter(c => c).join(' ');
	return props.label ?
		<span className={className} role='img' aria-label={props.label}>{props.glyph}</span>
		: <span className={className} aria-hidden='true'>{props.glyph}</span>;
};
