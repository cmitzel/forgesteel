import { Hero, HeroOverview } from '@/models/hero';
import { TokenInfo, TokenLogic } from '@/logic/token-logic';
import { CSSProperties } from 'react';
import { HeroLogic } from '@/logic/hero-logic';
import { Monster } from '@/models/monster';
import { MonsterGroup } from '@/models/monster-group';
import { MonsterLogic } from '@/logic/monster-logic';
import { Pregen } from '@/models/pregen';
import { Terrain } from '@/models/terrain';
import { TerrainLogic } from '@/logic/terrain-logic';

import './token.scss';

interface Props {
	token: TokenInfo;
	size?: number;
	onClick?: () => void;
}

export const Token = (props: Props) => {
	const size = props.size ?? 22;
	let className = `token ${props.token.role.toLowerCase()}`;
	if (props.onClick) {
		className += ' clickable';
	}
	let innerClassName = `inner-token ${props.token.kind}`;
	if (props.token.defeated) {
		innerClassName += ' defeated';
	}

	return (
		<div
			className={className}
			style={{ width: `${size}px`, height: `${size}px`, padding: `${size * 0.08}px` }}
			title={props.token.name}
			onClick={props.onClick}
		>
			<div
				className={innerClassName}
				style={{ fontSize: `${size * 0.3}px`, letterSpacing: `-${size * 0.01}px` }}
			>
				{
					props.token.picture ?
						<img className='portrait' src={props.token.picture} title={props.token.name} />
						:
						props.token.monogram
				}
			</div>
		</div>
	);
};

interface HeroTokenProps {
	hero: Hero;
	size?: number;
	onClick?: () => void;
}

export const HeroToken = (props: HeroTokenProps) => {
	return (
		<Token token={TokenLogic.fromHero(props.hero)} size={props.size} onClick={props.onClick} />
	);
};

interface PregenTokenProps {
	pregen: Pregen;
	size?: number;
	onClick?: () => void;
}

export const PregenToken = (props: PregenTokenProps) => {
	return (
		<Token token={TokenLogic.fromPregen(props.pregen)} size={props.size} onClick={props.onClick} />
	);
};

interface HeroOverviewTokenProps {
	hero: HeroOverview;
	size?: number;
	onClick?: () => void;
}

export const HeroOverviewToken = (props: HeroOverviewTokenProps) => {
	return (
		<Token token={TokenLogic.fromHeroOverview(props.hero)} size={props.size} onClick={props.onClick} />
	);
};

interface HeroInfoProps {
	hero: Hero;
	style?: CSSProperties;
}

export const HeroInfo = (props: HeroInfoProps) => {
	return (
		<div className='combatant-button-content' style={props.style}>
			<HeroToken hero={props.hero} size={30} />
			<div className='combatant-button-details'>
				<div className='combatant-name'>{props.hero.name}</div>
				<div className='combatant-info'>{HeroLogic.getHeroDescription(props.hero)}</div>
			</div>
		</div>
	);
};

interface PregenInfoProps {
	pregen: Pregen;
	style?: CSSProperties;
}

export const PregenInfo = (props: PregenInfoProps) => {
	return (
		<div className='combatant-button-content' style={props.style}>
			<PregenToken pregen={props.pregen} size={30} />
			<div className='combatant-button-details'>
				<div className='combatant-name'>{props.pregen.name}</div>
				<div className='combatant-info'>{props.pregen.description}</div>
			</div>
		</div>
	);
};

interface MonsterTokenProps {
	monster: Monster;
	monsterGroup?: MonsterGroup;
	size?: number;
	onClick?: () => void;
}

export const MonsterToken = (props: MonsterTokenProps) => {
	return (
		<Token token={TokenLogic.fromMonster(props.monster, props.monsterGroup)} size={props.size} onClick={props.onClick} />
	);
};

interface MonsterInfoProps {
	monster: Monster;
	style?: CSSProperties;
}

export const MonsterInfo = (props: MonsterInfoProps) => {
	return (
		<div className='combatant-button-content' style={props.style}>
			<MonsterToken monster={props.monster} size={30} />
			<div className='combatant-button-details'>
				<div className='combatant-name'>{props.monster.name}</div>
				<div className='combatant-info'>{MonsterLogic.getMonsterDescription(props.monster)}</div>
			</div>
		</div>
	);
};

interface TerrainInfoProps {
	terrain: Terrain;
	style?: CSSProperties;
}

export const TerrainInfo = (props: TerrainInfoProps) => {
	return (
		<div className='combatant-button-content' style={props.style}>
			<div className='combatant-button-details'>
				<div className='combatant-name'>{props.terrain.name}</div>
				<div className='combatant-info'>{TerrainLogic.getTerrainDescription(props.terrain)}</div>
			</div>
		</div>
	);
};
