import { Ancestry } from '@/models/ancestry';
import { Career } from '@/models/career';
import { FormatLogic } from '@/logic/format-logic';
import { Hero } from '@/models/hero';
import { HeroClass } from '@/models/class';
import { HeroLogic } from '@/logic/hero-logic';
import { ReactNode } from 'react';

import './hero-identity.scss';

interface Props {
	hero: Hero;
	onSelectAncestry: (ancestry: Ancestry) => void;
	onSelectClass: (heroClass: HeroClass) => void;
	onSelectCareer: (career: Career) => void;
	// Desktop hero sheet: Size, Speed, Disengage and Stability follow, muted
	showStats?: boolean;
}

const Link = (props: { label: string, onClick: () => void, children: string }) => (
	<button type='button' className='nu-identity-link' aria-label={`${props.label}: ${props.children}. Show details`} onClick={props.onClick}>{props.children}</button>
);

/**
 * Who the hero is, on one line under the name: "High Elf · Tactician (Vanguard) · Soldier · Level 1".
 * Ancestry, class and career each open their description.
 */
export const HeroIdentityLine = (props: Props) => {
	const { hero } = props;
	const specialization = HeroLogic.getClassSpecialization(hero);
	const className = hero.class ? (specialization.length > 0 ? `${hero.class.name} (${specialization.join(', ')})` : hero.class.name) : null;

	const parts: ReactNode[] = [];
	if (hero.ancestry) {
		parts.push(<Link key='ancestry' label='Ancestry' onClick={() => props.onSelectAncestry(hero.ancestry!)}>{hero.ancestry.name}</Link>);
	}
	if (hero.class && className) {
		parts.push(<Link key='class' label='Class' onClick={() => props.onSelectClass(hero.class!)}>{className}</Link>);
	}
	if (hero.career) {
		parts.push(<Link key='career' label='Career' onClick={() => props.onSelectCareer(hero.career!)}>{hero.career.name}</Link>);
	}
	parts.push(<span key='level'>Level {hero.class?.level ?? 1}</span>);

	if (props.showStats) {
		const speed = HeroLogic.getSpeed(hero);
		[
			FormatLogic.getSize(HeroLogic.getSize(hero)),
			`Speed ${FormatLogic.getSpeed(speed)}`,
			`Disengage ${HeroLogic.getDisengage(hero)}`,
			`Stability ${HeroLogic.getStability(hero)}`
		].forEach(stat => parts.push(<span key={stat} className='nu-identity-stat'>{stat}</span>));
	}

	return (
		<div className='nu-identity-line'>
			{parts.map((p, n) => <span key={n} className='nu-identity-part'>{n > 0 ? <span className='nu-identity-sep' aria-hidden='true'>·</span> : null}{p}</span>)}
		</div>
	);
};
