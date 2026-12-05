import { Characteristic } from '@/enums/characteristic';
import { CharacteristicMark } from '@/components/controls/new-ui/glyph/characteristic-mark';
import { Collections } from '@/utils/collections';
import { Hero } from '@/models/hero';
import { HeroLogic } from '@/logic/hero-logic';
import { HeroSheetUILogic } from '@/logic/hero-sheet-ui-logic';
import { Portrait } from '@/components/controls/new-ui/portrait/portrait';
import { ReactNode } from 'react';
import { Sheet } from '@/components/controls/new-ui/sheet/sheet';
import { Sourcebook } from '@/models/sourcebook';
import { SourcebookLogic } from '@/logic/sourcebook-logic';
import { TokenLogic } from '@/logic/token-logic';

import './party-sheet.scss';

interface Props {
	// The folder whose shown heroes make the party; null when closed
	folder: string | null;
	heroes: Hero[];
	sourcebooks: Sourcebook[];
	onClose: () => void;
}

const characteristics = [ Characteristic.Might, Characteristic.Agility, Characteristic.Reason, Characteristic.Intuition, Characteristic.Presence ];

const signed = (value: number) => value < 0 ? `−${Math.abs(value)}` : `+${value}`;

/**
 * The party side by side (the classic Party view, new): each shown hero in the folder as a column, with their stamina,
 * recoveries and heroic resource, characteristics, then which of them have each skill, language and equipment
 * proficiency any of them has. For planning who does what, so it's for reading only.
 */
export const PartySheet = (props: Props) => {
	const heroes = props.folder === null ? [] : HeroLogic.getPartyHeroes(props.heroes, props.folder);

	const languages = SourcebookLogic.getLanguages(props.sourcebooks)
		.map(l => l.name)
		.filter(l => heroes.some(h => HeroLogic.getLanguages(h, props.sourcebooks).some(x => x.name === l)));
	const skills = SourcebookLogic.getSkills(props.sourcebooks)
		.map(s => s.name)
		.filter(s => heroes.some(h => HeroLogic.getSkills(h, props.sourcebooks).some(x => x.name === s)));
	const proficiencies = Collections.distinct(heroes.flatMap(h => HeroLogic.getProficiencies(h)), x => x).sort();

	const head = (
		<thead>
			<tr>
				<th />
				{
					heroes.map(h => (
						<th key={h.id} scope='col'>
							<span className='nu-party-hero'>
								<Portrait token={TokenLogic.fromHero(h)} size={32} />
								<span>{h.name || 'Unnamed hero'}</span>
							</span>
						</th>
					))
				}
			</tr>
		</thead>
	);

	const table = (title: string, rows: { label: ReactNode, cells: ReactNode[] }[]) => (
		rows.length > 0 ?
			<section className='nu-party-section'>
				<h3 className='nu-party-heading'>{title}</h3>
				<div className='nu-party-scroll'>
					<table className='nu-party-table'>
						{head}
						<tbody>
							{
								rows.map((r, n) => (
									<tr key={n}>
										<th scope='row'>{r.label}</th>
										{r.cells.map((c, i) => <td key={heroes[i].id}>{c}</td>)}
									</tr>
								))
							}
						</tbody>
					</table>
				</div>
			</section>
			: null
	);

	// Which heroes have it: a ◆ for each, as the Reference marks the hero's own
	const has = (test: (hero: Hero) => boolean) => heroes.map(h => test(h) ? <span className='nu-party-has' role='img' aria-label='Yes'>◆</span> : null);

	return (
		<Sheet
			open={props.folder !== null}
			onClose={props.onClose}
			variant='dialog'
			eyebrow='Party'
			title={props.folder || 'Heroes'}
		>
			<div className='nu-party'>
				{
					table('Resources', [
						{
							label: 'Stamina',
							cells: heroes.map(h => {
								const max = HeroLogic.getStamina(h);
								const state = HeroSheetUILogic.getStaminaState(h);
								return max > 0 ?
									<span className={`nu-party-stamina nu-party-stamina--${state}`}>
										{max - h.state.staminaDamage} / {max}
										<span className='nu-party-sub'>{HeroSheetUILogic.getStaminaStateLabel(state)}</span>
									</span>
									: '—';
							})
						},
						{
							label: 'Recoveries',
							cells: heroes.map(h => {
								const max = HeroLogic.getRecoveries(h);
								return max > 0 ? `${max - h.state.recoveriesUsed} / ${max}` : '—';
							})
						},
						{
							label: 'Heroic resource',
							cells: heroes.map(h => {
								const resources = HeroLogic.getHeroicResources(h);
								return resources.length > 0 ?
									resources.map(r => <span key={r.id} className='nu-party-resource'>{r.value} <span className='nu-party-sub'>{r.name}</span></span>)
									: '—';
							})
						}
					])
				}
				{
					table('Characteristics', characteristics.map(ch => ({
						label: <CharacteristicMark characteristic={ch} withName={true} />,
						cells: heroes.map(h => signed(HeroLogic.getCharacteristic(h, ch)))
					})))
				}
				{table('Skills', skills.map(s => ({ label: s, cells: has(h => HeroLogic.getSkills(h, props.sourcebooks).some(x => x.name === s)) })))}
				{table('Languages', languages.map(l => ({ label: l, cells: has(h => HeroLogic.getLanguages(h, props.sourcebooks).some(x => x.name === l)) })))}
				{table('Equipment', proficiencies.map(p => ({ label: p, cells: has(h => HeroLogic.getProficiencies(h).includes(p)) })))}
			</div>
		</Sheet>
	);
};
