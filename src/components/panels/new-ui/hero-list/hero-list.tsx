import { EyeInvisibleOutlined, EyeOutlined, TeamOutlined } from '@ant-design/icons';
import { Button } from 'antd';
import { Collections } from '@/utils/collections';
import { Empty } from '@/components/controls/new-ui/sheet-card/sheet-card';
import { Hero } from '@/models/hero';
import { Portrait } from '@/components/controls/new-ui/portrait/portrait';
import { TokenLogic } from '@/logic/token-logic';
import { Utils } from '@/utils/utils';

import './hero-list.scss';

interface Props {
	heroes: Hero[];
	searchTerm: string;
	onOpen: (hero: Hero) => void;
	onSetActive: (hero: Hero, active: boolean) => void;
	onShowParty: (folder: string) => void;
	onNewHero: () => void;
}

// "Level 1 · Dwarf Fury"; a hero with nothing picked yet says so
export const getHeroListMeta = (hero: Hero) => {
	const identity = [ hero.ancestry?.name, hero.class?.name ].filter(x => !!x).join(' ');
	if (!identity) {
		return 'Nothing chosen yet';
	}
	return hero.class ? `Level ${hero.class.level} · ${identity}` : identity;
};

const matches = (hero: Hero, searchTerm: string) => Utils.textMatches([
	hero.name,
	hero.ancestry?.name || '',
	hero.culture?.name || '',
	hero.career?.name || '',
	hero.class?.name || '',
	hero.complication?.name || ''
], searchTerm);

const HeroRow = (props: { hero: Hero, onOpen: () => void, onSetActive: (active: boolean) => void }) => {
	const hero = props.hero;
	const name = hero.name || 'Unnamed hero';
	return (
		<li className={hero.isActive ? 'nu-hero-row' : 'nu-hero-row nu-hero-row--hidden'}>
			<button type='button' className='nu-hero-row-open' onClick={props.onOpen}>
				<Portrait token={TokenLogic.fromHero(hero)} size={44} />
				<span className='nu-hero-row-text'>
					<span className='nu-hero-row-name'>{name}</span>
					<span className='nu-hero-row-meta'>
						{getHeroListMeta(hero)}
						{hero.isActive ? null : <span className='nu-hero-row-tag'> · Hidden</span>}
					</span>
				</span>
			</button>
			<Button
				type='text'
				className='nu-hero-row-visibility'
				icon={hero.isActive ? <EyeOutlined /> : <EyeInvisibleOutlined />}
				aria-label={hero.isActive ? `Hide ${name}` : `Show ${name}`}
				aria-pressed={!hero.isActive}
				title={hero.isActive ? 'Hide: left out of the party and new encounters' : 'Show: back in the party and new encounters'}
				onClick={() => props.onSetActive(!hero.isActive)}
			/>
		</li>
	);
};

/**
 * The new UI's Heroes page body (docs/new-ui/mockups/Heroes.html, PhoneHeroes.html): the heroes grouped by folder, each
 * a row with its portrait, name and "Level 1 · Dwarf Fury". A row opens the hero's sheet; its eye hides the hero from the
 * party and new encounters (`isActive`), as the classic list's eye does. A folder with two or more shown heroes offers
 * its Party view.
 */
export const HeroList = (props: Props) => {
	if (props.heroes.length === 0) {
		return (
			<div className='nu-hero-list'>
				<Empty text='No heroes yet' action='Create one' onAction={props.onNewHero} />
			</div>
		);
	}

	// Named folders in order, then the heroes in no folder
	const folders = Collections.distinct(props.heroes.map(h => h.folder), f => f)
		.sort((a, b) => (a === '' ? 1 : 0) - (b === '' ? 1 : 0) || a.localeCompare(b));
	const groups = folders
		.map(folder => ({
			folder: folder,
			all: props.heroes.filter(h => h.folder === folder),
			shown: Collections.sort(props.heroes.filter(h => (h.folder === folder) && matches(h, props.searchTerm)), h => h.name)
		}))
		.filter(g => g.shown.length > 0);

	if (groups.length === 0) {
		return (
			<div className='nu-hero-list'>
				<Empty text={`No heroes match “${props.searchTerm}”`} />
			</div>
		);
	}

	return (
		<div className='nu-hero-list'>
			{
				groups.map(g => {
					const inPlay = g.all.filter(h => h.isActive).length;
					const label = g.folder || (folders.length > 1 ? 'Unfiled' : 'Heroes');
					return (
						<section key={g.folder} className='nu-hero-group' aria-label={label}>
							<div className='nu-hero-group-head'>
								<h2 className='nu-hero-group-title'>{label}</h2>
								<span className='nu-hero-group-count'>
									{inPlay === g.all.length ? `${g.all.length} ${g.all.length === 1 ? 'hero' : 'heroes'}` : `${inPlay} of ${g.all.length} shown`}
								</span>
								{
									inPlay >= 2 ?
										<Button type='link' size='small' className='nu-hero-group-party' icon={<TeamOutlined />} onClick={() => props.onShowParty(g.folder)}>
											Party
										</Button>
										: null
								}
							</div>
							<ul className='nu-hero-rows'>
								{g.shown.map(h => <HeroRow key={h.id} hero={h} onOpen={() => props.onOpen(h)} onSetActive={active => props.onSetActive(h, active)} />)}
							</ul>
						</section>
					);
				})
			}
		</div>
	);
};
