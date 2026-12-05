import { CommunityGlyph } from '@/components/controls/new-ui/glyph/glyphs';
import { ReactNode } from 'react';

import '@/components/controls/new-ui/glyph/glyph.scss';
import './stat-tiles.scss';

export interface StatTile {
	key: string;
	label: string;
	// A glyph shown before the label, e.g. a characteristic's block (glyphs.ts)
	glyph?: string;
	value: number;
	// Small text after the number, such as a potency resistance ("+1")
	suffix?: string;
	// Shown in the corner, such as a roll modifier marker
	extra?: ReactNode;
	// What the extra means, for its tooltip and the screen reader ("Some Presence tests have a modifier")
	extraLabel?: string;
	onRoll: () => void;
}

interface Props {
	tiles: StatTile[];
	// The one-line hint shown under the row on touch devices
	hint?: string;
	// Show +2 rather than 2
	signed?: boolean;
}

// Real minus signs, so negative values line up with positive ones under tabular-nums
export const formatStat = (value: number) => value < 0 ? `−${Math.abs(value)}` : `${value}`;

const signed = (value: number) => value < 0 ? `−${Math.abs(value)}` : `+${value}`;

// The 2d10 dice (DS Community Glyphs+) that mark every rollable value, and nothing else
export const D10Glyph = () => <span className='nu-glyph nu-glyph--community nu-d10' aria-hidden='true'>{CommunityGlyph.dice}</span>;

/**
 * The five characteristics as tap-to-roll tiles (docs/new-ui/DESIGN.md → StatTiles).
 * Each tile is its own pressable box with the d10 glyph under the number.
 */
export const StatTiles = (props: Props) => {
	return (
		<div className='nu-stat-tiles'>
			<div className='nu-stat-tiles-row'>
				{
					props.tiles.map(tile => (
						<button
							key={tile.key}
							type='button'
							className='nu-stat-tile'
							aria-label={`Roll ${tile.label} test, ${signed(tile.value)}${tile.extraLabel ? `. ${tile.extraLabel}` : ''}`}
							onClick={tile.onRoll}
						>
							<span className='nu-stat-tile-label'>
								{tile.glyph ? <span className='nu-glyph nu-glyph--chip' aria-hidden='true'>{tile.glyph}</span> : null}
								{tile.label}
							</span>
							<span className='nu-stat-tile-value'>
								{props.signed ? signed(tile.value) : formatStat(tile.value)}
								{tile.suffix ? <span className='nu-stat-tile-suffix'>{tile.suffix}</span> : null}
							</span>
							<D10Glyph />
							{tile.extra ? <span className='nu-stat-tile-extra' title={tile.extraLabel} aria-hidden='true'>{tile.extra}</span> : null}
						</button>
					))
				}
			</div>
			{props.hint ? <div className='nu-stat-tiles-hint'>{props.hint}</div> : null}
		</div>
	);
};
