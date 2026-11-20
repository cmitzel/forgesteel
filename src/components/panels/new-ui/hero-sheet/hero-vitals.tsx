import { Button, Select } from 'antd';
import { ConditionEndType, ConditionType } from '@/enums/condition-type';
import { HeroSheetUILogic, StaminaState } from '@/logic/hero-sheet-ui-logic';
import { ReactNode, useState } from 'react';
import { Collections } from '@/utils/collections';
import { ConditionExtractionLogic } from '@/logic/condition-extraction-logic';
import { ConditionLogic } from '@/logic/condition-logic';
import { DamageModifierType } from '@/enums/damage-modifier-type';
import { DeleteOutlined } from '@ant-design/icons';
import { Hero } from '@/models/hero';
import { HeroLogic } from '@/logic/hero-logic';
import { HeroModalType } from '@/enums/hero-modal-type';
import { Modal } from '@/components/modals/modal/modal';
import { ResourceGainFrequency } from '@/enums/resource-gain-frequency';
import { RulesPage } from '@/enums/rules-page';
import { Sheet } from '@/components/controls/new-ui/sheet/sheet';
import { Sourcebook } from '@/models/sourcebook';
import { Stepper } from '@/components/controls/new-ui/stepper/stepper';
import { Utils } from '@/utils/utils';
import { formatStat } from '@/components/controls/new-ui/stat-tiles/stat-tiles';
import { useOptions } from '@/contexts/data-context';

type Vital = 'stamina' | 'recoveries' | 'victories' | 'resource' | 'conditions' | 'surges';

interface Props {
	hero: Hero;
	sourcebooks: Sourcebook[];
	// The stamina box's tick-mark bar (desktop); phones show the colour alone
	showBar: boolean;
	onChangeHero: (hero: Hero) => void;
	onShowState: (type: HeroModalType) => void;
	onShowReference: (page: RulesPage) => void;
}

const standardConditions = Object.values(ConditionType).filter(c => (c !== ConditionType.Custom) && (c !== ConditionType.Quick));
const endTypes = [ ConditionEndType.EndOfTurn, ConditionEndType.SaveEnds, ConditionEndType.UntilRemoved ];

const frequencyText = (frequency: ResourceGainFrequency) => {
	switch (frequency) {
		case ResourceGainFrequency.OncePerRound:
			return ' (per round)';
		case ResourceGainFrequency.OncePerEncounter:
			return ' (per encounter)';
	}
	return '';
};

/**
 * The stamina bar: from the dead threshold to max, with ticks where dying (0) and winded start.
 */
export const StaminaBar = (props: { hero: Hero }) => {
	const max = HeroLogic.getStamina(props.hero);
	const current = max - props.hero.state.staminaDamage;
	const windedAt = HeroLogic.getWindedThreshold(props.hero);
	const deadAt = HeroLogic.getDeadThreshold(props.hero);
	const state = HeroSheetUILogic.getStaminaState(props.hero);
	const pos = (v: number) => {
		const span = max - deadAt;
		return span > 0 ? Math.max(0, Math.min(1, (v - deadAt) / span)) * 100 : 0;
	};

	return (
		<span className={`nu-stamina-bar nu-stamina--${state}`} aria-hidden='true'>
			<span className='nu-stamina-bar-track'>
				<span className='nu-stamina-bar-fill' style={{ width: `${pos(current)}%` }} />
				<span className='nu-stamina-bar-tick' style={{ left: `${pos(0)}%` }} />
				<span className='nu-stamina-bar-tick' style={{ left: `${pos(windedAt)}%` }} />
			</span>
			<span className='nu-stamina-bar-labels'>
				<span style={{ left: '0%' }}>{formatStat(deadAt)}</span>
				<span style={{ left: `${pos(0)}%` }}>0</span>
				<span style={{ left: `${pos(windedAt)}%` }}>{windedAt}</span>
				<span style={{ left: '100%' }}>{max}</span>
			</span>
		</span>
	);
};

// A labelled list of facts in a sheet ("Recovery value · 11 Stamina")
const Facts = (props: { rows: { label: ReactNode, value: ReactNode }[] }) => (
	<dl className='nu-vsheet-facts'>
		{
			props.rows.map((r, n) => (
				<div key={n} className='nu-vsheet-fact'>
					<dt>{r.label}</dt>
					<dd>{r.value}</dd>
				</div>
			))
		}
	</dl>
);

const Heading = (props: { children: ReactNode }) => <h3 className='nu-vsheet-heading'>{props.children}</h3>;

const Note = (props: { children: ReactNode }) => <p className='nu-vsheet-note'>{props.children}</p>;

// An amount and the things to do with it (Damage / Heal)
const AmountRow = (props: { label: string, actions: { key: string, label: string, className: string, apply: (n: number) => void }[] }) => {
	const [ entry, setEntry ] = useState<string>('');
	const amount = /^\d+$/.test(entry) ? parseInt(entry, 10) : null;

	return (
		<div className='nu-vsheet-amount'>
			<input
				className='nu-vsheet-amount-input'
				type='text'
				inputMode='numeric'
				pattern='[0-9]*'
				autoComplete='off'
				aria-label={props.label}
				placeholder='Amount'
				value={entry}
				onChange={e => setEntry(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))}
				onKeyDown={e => {
					if ((e.key === 'Enter') && (amount !== null)) {
						props.actions[0].apply(amount);
						setEntry('');
					}
				}}
			/>
			{
				props.actions.map(a => (
					<Button
						key={a.key}
						className={a.className}
						disabled={amount === null}
						onClick={() => {
							a.apply(amount!);
							setEntry('');
						}}
					>
						{a.label}
					</Button>
				))
			}
		</div>
	);
};

/**
 * The pinned vitals: six read-out boxes, each opening its own sheet with the controls and the rules (docs/new-ui/DESIGN.md → Hero sheet).
 */
export const HeroVitals = (props: Props) => {
	const [ open, setOpen ] = useState<Vital | null>(null);
	const options = useOptions();
	const sourcebooks = props.sourcebooks;
	const hero = props.hero;

	const update = (change: (copy: Hero) => void) => {
		const copy = Utils.copy(hero);
		change(copy);
		props.onChangeHero(copy);
	};

	const close = () => setOpen(null);

	// Another view takes over from the sheet
	const showState = (type: HeroModalType) => {
		close();
		props.onShowState(type);
	};

	const maxStamina = HeroLogic.getStamina(hero);
	const stamina = maxStamina - hero.state.staminaDamage;
	const staminaState: StaminaState = HeroSheetUILogic.getStaminaState(hero);
	const staminaLabel = HeroSheetUILogic.getStaminaStateLabel(staminaState);
	const windedAt = HeroLogic.getWindedThreshold(hero);
	const deadAt = HeroLogic.getDeadThreshold(hero);

	const maxRecoveries = HeroLogic.getRecoveries(hero);
	const recoveries = maxRecoveries - hero.state.recoveriesUsed;
	const recoveryValue = HeroLogic.getRecoveryValue(hero);

	const resources = HeroLogic.getHeroicResources(hero);
	const resource = resources.find(r => r.type === 'heroic') ?? resources[0];

	const conditions = hero.state.conditions;
	const conditionNames = conditions.map(c => ConditionLogic.getName(c));

	const surgeDamage = HeroLogic.calculateSurgeDamage(hero);

	const boxes: { key: Vital, caption: string, short: string, value: ReactNode, line: ReactNode, label: string, className?: string }[] = [
		{
			key: 'stamina',
			// Desktop: the state goes up in the caption and the bar sits beside the number
			caption: props.showBar ? `Stamina · ${staminaLabel}` : 'Stamina',
			short: 'Stamina',
			value: (
				<>
					<span className={`nu-stamina--${staminaState}`}>{formatStat(stamina)}<span className='nu-vbox-max'> / {maxStamina}</span></span>
					{props.showBar ? <StaminaBar hero={hero} /> : null}
				</>
			),
			line: props.showBar ?
				(hero.state.staminaTemp > 0 ? `+${hero.state.staminaTemp} temporary` : null)
				: <span className={`nu-vbox-state nu-stamina--${staminaState}`}>{hero.state.staminaTemp > 0 ? `${staminaLabel} · +${hero.state.staminaTemp} temp` : staminaLabel}</span>,
			label: `Stamina ${stamina} of ${maxStamina}, ${staminaLabel}${hero.state.staminaTemp > 0 ? `, ${hero.state.staminaTemp} temporary` : ''}`
		},
		{
			key: 'recoveries',
			caption: 'Recoveries',
			short: 'Rec',
			value: <>{recoveries}<span className='nu-vbox-max'> / {maxRecoveries}</span></>,
			line: `${recoveryValue} stamina each`,
			label: `Recoveries ${recoveries} of ${maxRecoveries}, ${recoveryValue} stamina each`
		},
		{
			key: 'victories',
			caption: 'Victories',
			short: 'Vic',
			value: hero.state.victories,
			line: `XP ${hero.state.xp} · respite`,
			label: `Victories ${hero.state.victories}, XP ${hero.state.xp}`
		},
		{
			key: 'resource',
			caption: resource ? resource.name : 'Resource',
			short: resource ? resource.name : 'Resource',
			value: resource ? <span className='nu-vbox-resource'>{formatStat(resource.value)}</span> : '—',
			line: 'Heroic resource',
			label: resource ? `${resource.name} ${resource.value}` : 'No heroic resource'
		},
		{
			key: 'conditions',
			caption: 'Conditions',
			short: 'Cond',
			value: conditions.length,
			line: conditionNames.length > 0 ? conditionNames.join(', ') : 'None',
			label: `Conditions: ${conditionNames.length > 0 ? conditionNames.join(', ') : 'none'}`,
			className: conditions.length > 0 ? 'nu-vbox--alert' : undefined
		},
		{
			key: 'surges',
			caption: 'Surges',
			short: 'Surges',
			value: hero.state.surges,
			line: 'Tap for rules',
			label: `Surges ${hero.state.surges}`
		}
	];

	const getStaminaSheet = () => (
		<>
			<Stepper
				label='Stamina'
				value={stamina}
				suffix={`/ ${maxStamina}`}
				max={maxStamina}
				onChange={v => update(copy => copy.state.staminaDamage = maxStamina - v)}
			/>
			<StaminaBar hero={hero} />
			<Heading>Take damage or heal</Heading>
			<AmountRow
				label='Amount of damage or healing'
				actions={[
					{ key: 'damage', label: 'Damage', className: 'nu-btn-damage', apply: n => update(copy => HeroSheetUILogic.takeDamage(copy, n)) },
					{ key: 'heal', label: 'Heal', className: 'nu-btn-heal', apply: n => update(copy => HeroSheetUILogic.heal(copy, n)) }
				]}
			/>
			<Heading>Temporary stamina</Heading>
			<Stepper label='Temporary stamina' value={hero.state.staminaTemp} min={0} onChange={v => update(copy => copy.state.staminaTemp = v)} />
			<Note>Temporary stamina is lost first.</Note>
			<Heading>Thresholds</Heading>
			<Facts
				rows={[
					{ label: 'Full', value: maxStamina },
					{ label: 'Winded', value: `${windedAt} or less` },
					{ label: 'Dying', value: '0 or less' },
					{ label: 'Dead', value: formatStat(deadAt) }
				]}
			/>
		</>
	);

	const getRecoveriesSheet = () => (
		<>
			<div className='nu-vsheet-big'>
				<b>{recoveries}<span className='nu-vbox-max'> / {maxRecoveries}</span></b>
				<small>Recoveries left</small>
			</div>
			<Button type='primary' block={true} disabled={recoveries <= 0} onClick={() => update(copy => HeroSheetUILogic.spendRecovery(copy))}>
				Spend a recovery · +{recoveryValue} Stamina
			</Button>
			<Note>Stamina now <b>{formatStat(stamina)} / {maxStamina}</b>. In combat you can only spend one when a rule or ability lets you.</Note>
			<Heading>Adjust</Heading>
			<Stepper label='Recoveries' value={recoveries} min={0} max={maxRecoveries} onChange={v => update(copy => copy.state.recoveriesUsed = maxRecoveries - v)} />
			<Heading>How it works</Heading>
			<Facts
				rows={[
					{ label: 'Recovery value', value: `${recoveryValue} Stamina` },
					{ label: 'Maximum', value: maxRecoveries },
					{ label: 'Refilled by', value: 'Taking a respite' }
				]}
			/>
		</>
	);

	const getVictoriesSheet = () => (
		<>
			<Stepper label='Victories' value={hero.state.victories} min={0} onChange={v => update(copy => copy.state.victories = v)} />
			<div className='nu-vsheet-big'>
				<b>{hero.state.xp}</b>
				<small>Experience (XP)</small>
			</div>
			{
				HeroLogic.canLevelUp(hero, options) ?
					<Button block={true} onClick={() => showState(HeroModalType.Resources)}>Level up</Button>
					: null
			}
			<Button type='primary' block={true} onClick={() => showState(HeroModalType.Respite)}>Take a respite</Button>
			<Note>
				Converts {hero.state.victories} {hero.state.victories === 1 ? 'victory' : 'victories'} to XP, then resets victories to 0 and restores Stamina and Recoveries.
			</Note>
			<Heading>How it works</Heading>
			<Facts
				rows={[
					{ label: 'Earn a victory', value: 'Each encounter or challenge overcome' },
					{ label: 'On a respite', value: 'Victories become XP' },
					{ label: 'Wealth · Renown', value: `${HeroLogic.getWealth(hero)} · ${HeroLogic.getRenown(hero)}` }
				]}
			/>
			<Button type='link' onClick={() => showState(HeroModalType.Resources)}>Change XP, wealth or renown</Button>
		</>
	);

	const getResourceSheet = () => {
		if (resources.length === 0) {
			return <Note>This hero has no heroic resource yet. Choose a class to get one.</Note>;
		}

		const spends = HeroLogic.getAbilities(hero, sourcebooks, [])
			.map(a => a.ability)
			.filter(a => (typeof a.cost === 'number') && (a.cost > 0))
			.sort((a, b) => ((a.cost as number) - (b.cost as number)) || a.name.localeCompare(b.name));

		return (
			<>
				{
					resources.map(r => (
						<div key={r.id} className='nu-vsheet-group'>
							{resources.length > 1 ? <Heading>{r.name}</Heading> : null}
							<Stepper label={r.name} value={r.value} min={r.canBeNegative ? undefined : 0} onChange={v => update(copy => HeroSheetUILogic.setHeroicResource(copy, r.id, v))} />
							{
								r.gains.length > 0 ?
									<>
										<Heading>Gaining {r.name.toLowerCase()}</Heading>
										<Facts rows={r.gains.map(g => ({ label: <>{g.trigger}<span className='nu-vsheet-muted'>{frequencyText(g.frequency)}</span></>, value: `+${g.value}` }))} />
									</>
									: null
							}
						</div>
					))
				}
				{
					spends.length > 0 && resource ?
						<>
							<Heading>Spending {resource.name.toLowerCase()}</Heading>
							<Facts rows={spends.map(a => ({ label: a.name, value: `${a.cost}${a.repeatable ? '+' : ''}` }))} />
						</>
						: null
				}
				{resource ? <Note>{resource.name} resets to 0 at the end of an encounter.</Note> : null}
			</>
		);
	};

	const getConditionsSheet = () => {
		const immune = HeroLogic.getConditionImmunities(hero);
		const others = conditions.filter(c => (c.type === ConditionType.Custom) || (c.type === ConditionType.Quick));
		const damageModifiers = HeroLogic.getDamageModifiers(hero);
		const immunities = damageModifiers.filter(dm => dm.modifierType === DamageModifierType.Immunity).map(dm => `${dm.damageType} ${dm.value}`);
		const weaknesses = damageModifiers.filter(dm => dm.modifierType === DamageModifierType.Weakness).map(dm => `${dm.damageType} ${dm.value}`);
		const inflicted = Collections.distinct(ConditionExtractionLogic.getConditionsForHero(hero, sourcebooks), c => c.name);
		const saveBonus = HeroLogic.getSaveBonus(hero);

		return (
			<>
				<table className='nu-conditions-table'>
					<thead>
						<tr>
							<th scope='col'>Condition</th>
							{endTypes.map(e => <th key={e} scope='col'>{e}</th>)}
						</tr>
					</thead>
					<tbody>
						{
							standardConditions.map(type => {
								const current = HeroSheetUILogic.getConditionEnd(hero, type);
								const isImmune = immune.includes(type);
								return (
									<tr key={type} className={current ? 'nu-condition-row nu-condition-row--active' : 'nu-condition-row'}>
										<th scope='row'>{type}</th>
										{
											isImmune ?
												<td colSpan={endTypes.length} className='nu-vsheet-muted'>Immune</td>
												:
												endTypes.map(e => (
													<td key={e}>
														<button
															type='button'
															className={current === e ? 'nu-condition-toggle nu-condition-toggle--on' : 'nu-condition-toggle'}
															aria-pressed={current === e}
															aria-label={`${type}, ${e.toLowerCase()}`}
															onClick={() => update(copy => HeroSheetUILogic.toggleCondition(copy, type, e))}
														>
															<span aria-hidden='true'>{current === e ? '◆' : '◇'}</span>
														</button>
													</td>
												))
										}
									</tr>
								);
							})
						}
					</tbody>
				</table>
				{
					others.length > 0 ?
						<div className='nu-custom-conditions'>
							{
								others.map(c => (
									<div key={c.id} className='nu-custom-condition'>
										<span className='nu-custom-condition-name'>{ConditionLogic.getName(c)}</span>
										<Select
											size='small'
											aria-label={`${ConditionLogic.getName(c)} ends`}
											value={c.ends}
											options={endTypes.map(e => ({ value: e, label: e }))}
											onChange={e => update(copy => HeroSheetUILogic.setConditionEnd(copy, c.id, e))}
										/>
										<Button size='small' type='text' icon={<DeleteOutlined />} aria-label={`Remove ${ConditionLogic.getName(c)}`} onClick={() => update(copy => HeroSheetUILogic.removeCondition(copy, c.id))} />
									</div>
								))
							}
						</div>
						: null
				}
				<CustomConditionRow onAdd={name => update(copy => HeroSheetUILogic.addCustomCondition(copy, name))} />
				<Note>
					Save ends: roll 1d10 at the end of your turn; {HeroLogic.getSaveThreshold(hero)} or higher removes it{saveBonus ? ` (+${saveBonus} to the roll)` : ''}.
				</Note>
				<Heading>Immunities · Weaknesses</Heading>
				<Facts
					rows={[
						{ label: 'Immunities', value: immunities.length > 0 ? immunities.join(', ') : 'None' },
						{ label: 'Weaknesses', value: weaknesses.length > 0 ? weaknesses.join(', ') : 'None' },
						...(immune.length > 0 ? [ { label: 'Can\'t be', value: immune.join(', ') } ] : [])
					]}
				/>
				{
					inflicted.length > 0 ?
						<>
							<Heading>Conditions you inflict</Heading>
							<Facts rows={inflicted.map(c => ({ label: <>{c.name}<span className='nu-vsheet-muted'> · {c.abilities.join(', ')}</span></>, value: c.ends.toLowerCase() }))} />
						</>
						: null
				}
				<Button
					type='link'
					onClick={() => {
						close();
						props.onShowReference(RulesPage.Conditions);
					}}
				>
					Condition rules
				</Button>
			</>
		);
	};

	const getSurgesSheet = () => {
		const gains = HeroLogic.getSurgeGains(hero);

		return (
			<>
				<Stepper label='Surges' value={hero.state.surges} min={0} onChange={v => update(copy => copy.state.surges = v)} />
				<Heading>Spending surges</Heading>
				<Facts
					rows={[
						{ label: '1 surge', value: `+${surgeDamage} damage to one target` },
						{ label: '2 surges', value: '+1 potency on one target' }
					]}
				/>
				<Heading>Potency · reference</Heading>
				<Facts
					rows={[
						{ label: 'Weak', value: HeroLogic.getPotency(hero, 'weak') },
						{ label: 'Average', value: HeroLogic.getPotency(hero, 'average') },
						{ label: 'Strong', value: HeroLogic.getPotency(hero, 'strong') }
					]}
				/>
				<Note>An effect like M&lt;1 lands if the target&apos;s characteristic is lower than the potency.</Note>
				<Note>Spend surges when you deal damage with an ability. Unspent surges are lost at the end of the encounter.</Note>
				<Heading>Gaining surges</Heading>
				{
					gains.length > 0 ?
						<Facts rows={gains.map(g => ({ label: <>{g.data.trigger}<span className='nu-vsheet-muted'>{frequencyText(g.data.frequency)}</span></>, value: `+${g.data.value}` }))} />
						: null
				}
				<Note>From class features and abilities, or by spending a hero token (the party&apos;s shared pool) for 2 surges.</Note>
			</>
		);
	};

	const sheets: Record<Vital, { eyebrow: string, title: string, content: () => ReactNode }> = {
		stamina: { eyebrow: 'Vitals', title: 'Stamina', content: getStaminaSheet },
		recoveries: { eyebrow: 'Vitals', title: 'Recoveries', content: getRecoveriesSheet },
		victories: { eyebrow: 'Progress', title: 'Victories & respite', content: getVictoriesSheet },
		resource: { eyebrow: 'Heroic resource', title: resource ? resource.name : 'Heroic resource', content: getResourceSheet },
		conditions: { eyebrow: 'Status', title: 'Conditions', content: getConditionsSheet },
		surges: { eyebrow: 'Combat', title: 'Surges & potency', content: getSurgesSheet }
	};

	return (
		<>
			<div className='nu-vitals'>
				{
					boxes.map(b => (
						<button
							key={b.key}
							type='button'
							className={[ 'nu-vbox', `nu-vbox--${b.key}`, b.className ?? '' ].filter(c => c).join(' ')}
							aria-label={`${b.label}. Open ${sheets[b.key].title}`}
							onClick={() => setOpen(b.key)}
						>
							<span className='nu-vbox-caption'>
								<span className='nu-vbox-caption-long'>{b.caption}</span>
								<span className='nu-vbox-caption-short'>{b.short}</span>
							</span>
							<span className='nu-vbox-value'>{b.value}</span>
							{b.line ? <span className='nu-vbox-line'>{b.line}</span> : null}
						</button>
					))
				}
			</div>
			<Sheet open={open !== null} onClose={close}>
				{
					open ?
						<Modal
							toolbar={
								<div className='nu-vsheet-title'>
									<span className='nu-vsheet-eyebrow'>{sheets[open].eyebrow}</span>
									<span className='nu-vsheet-name'>{sheets[open].title}</span>
								</div>
							}
							content={
								<div className='nu-vsheet'>
									{sheets[open].content()}
									<Button block={true} className='nu-vsheet-done' onClick={close}>Done</Button>
								</div>
							}
							onClose={close}
						/>
						: null
				}
			</Sheet>
		</>
	);
};

const CustomConditionRow = (props: { onAdd: (name: string) => void }) => {
	const [ name, setName ] = useState<string>('');
	const add = () => {
		if (name.trim()) {
			props.onAdd(name);
			setName('');
		}
	};

	return (
		<div className='nu-vsheet-amount'>
			<input
				className='nu-vsheet-amount-input'
				type='text'
				aria-label='Custom condition name'
				placeholder='Custom condition'
				value={name}
				onChange={e => setName(e.target.value)}
				onKeyDown={e => {
					if (e.key === 'Enter') {
						add();
					}
				}}
			/>
			<Button disabled={!name.trim()} onClick={add}>+ Add</Button>
		</div>
	);
};
