import { AmountAction, MenuAction, ValuePrompt } from '@/components/controls/new-ui/value-prompt/value-prompt';
import { ArrowDownOutlined, ArrowUpOutlined } from '@ant-design/icons';
import { Flex, Statistic } from 'antd';
import { StatTiles, formatStat } from '@/components/controls/new-ui/stat-tiles/stat-tiles';
import { Characteristic } from '@/enums/characteristic';
import { FeatureType } from '@/enums/feature-type';
import { FormatLogic } from '@/logic/format-logic';
import { Hero } from '@/models/hero';
import { HeroLogic } from '@/logic/hero-logic';
import { HeroModalType } from '@/enums/hero-modal-type';
import { RollModifierMarker } from '@/components/controls/roll-modifier-marker/roll-modifier-marker';
import { RollType } from '@/enums/roll-type';
import { StatsRow } from '@/components/panels/stats-row/stats-row';
import { Stepper } from '@/components/controls/new-ui/stepper/stepper';
import { Utils } from '@/utils/utils';
import { useIsSmall } from '@/hooks/use-is-small';
import { useNewUI } from '@/hooks/use-new-ui';
import { useOptions } from '@/contexts/data-context';
import { useState } from 'react';

import './stats-panel.scss';

interface Props {
	hero: Hero;
	onSelectCharacteristic: (characteristic: Characteristic) => void;
	onShowState: (type: HeroModalType) => void;
	// New UI: lets the steppers change stamina, recoveries, resources and surges in place
	onChangeHero?: (hero: Hero) => void;
}

const combatStateLabels: Record<string, string> = { healthy: 'Healthy', injured: 'Injured', winded: 'Winded', dying: 'Dying', dead: 'Dead' };

export const StatsPanel = (props: Props) => {
	const isSmall = useIsSmall();
	const options = useOptions();
	const newUI = useNewUI();
	const [ prompt, setPrompt ] = useState<'stamina' | 'recoveries' | null>(null);

	const useRows = options.compactView;

	const xpSuffix = HeroLogic.canLevelUp(props.hero, options) ? <ArrowUpOutlined /> : undefined;

	const size = HeroLogic.getSize(props.hero);
	const sizeSuffix = size.mod || undefined;

	const speed = HeroLogic.getSpeed(props.hero);
	const speedSuffix = HeroLogic.getSpeedModified(props.hero) ? <ArrowDownOutlined /> : undefined;
	const speedStr = speed.modes.length === 0 ? 'Speed' : `Speed (${FormatLogic.getSpeedModes(speed.modes).toLowerCase()})`;

	const maxStamina = HeroLogic.getStamina(props.hero);
	const stamina = props.hero.state.staminaDamage === 0 ? maxStamina : maxStamina - props.hero.state.staminaDamage;
	const staminaSuffix = props.hero.state.staminaDamage === 0 ? null : `/ ${maxStamina}`;

	const maxRecoveries = HeroLogic.getRecoveries(props.hero);
	const recoveries = props.hero.state.recoveriesUsed === 0 ? maxRecoveries : maxRecoveries - props.hero.state.recoveriesUsed;
	const recoveriesSuffix = props.hero.state.recoveriesUsed === 0 ? null : `/ ${maxRecoveries}`;

	const potencyResistances = HeroLogic.getPotencyResistances(props.hero);

	const getRollModifiers = (ch: Characteristic) => {
		return HeroLogic.getRollModifiers(props.hero)
			.filter(f => f.data.rollType === RollType.Test)
			.filter(f => f.data.characteristics.includes(ch))
			.map(m => m.data.modifier);
	};

	if (newUI && props.onChangeHero) {
		const onChangeHero = props.onChangeHero;
		const update = (change: (copy: Hero) => void) => {
			const copy = Utils.copy(props.hero);
			change(copy);
			onChangeHero(copy);
		};

		const combatState = HeroLogic.getCombatState(props.hero);
		let meterState: 'healthy' | 'winded' | 'dying' = 'healthy';
		if (combatState === 'dying' || combatState === 'dead') {
			meterState = 'dying';
		} else if (combatState === 'winded') {
			meterState = 'winded';
		}
		const currentStamina = maxStamina - props.hero.state.staminaDamage;
		const temp = props.hero.state.staminaTemp;
		const meterLabel = temp > 0 ? `${combatStateLabels[combatState]} · +${temp} temp` : combatStateLabels[combatState];

		// The same actions, wording and rules as the Vitals panel (HeroHealthPanel)
		const staminaActions: AmountAction[] = [
			{
				key: 'damage',
				label: 'Take Damage',
				primary: true,
				// Temporary stamina goes first
				apply: n => update(copy => {
					const toTemp = Math.min(n, copy.state.staminaTemp);
					copy.state.staminaTemp -= toTemp;
					copy.state.staminaDamage += n - toTemp;
				})
			},
			{ key: 'regain', label: 'Regain Stamina', apply: n => update(copy => copy.state.staminaDamage = Math.max(copy.state.staminaDamage - n, 0)) },
			{ key: 'temp', label: 'Add Temporary Stamina', apply: n => update(copy => copy.state.staminaTemp += n) }
		];

		const recoveryActions: MenuAction[] = [
			{
				key: 'spend-regain',
				label: 'Spend a Recovery',
				detail: `Regain up to ${HeroLogic.getRecoveryValue(props.hero)} Stamina`,
				disabled: props.hero.state.staminaDamage === 0 || props.hero.state.recoveriesUsed >= maxRecoveries,
				run: () => update(copy => {
					copy.state.recoveriesUsed += 1;
					copy.state.staminaDamage = Math.max(copy.state.staminaDamage - HeroLogic.getRecoveryValue(copy), 0);
				})
			},
			{
				key: 'spend',
				label: 'Spend a Recovery',
				detail: 'Don\'t regain Stamina',
				disabled: props.hero.state.recoveriesUsed >= maxRecoveries,
				run: () => update(copy => copy.state.recoveriesUsed += 1)
			},
			{
				key: 'regain',
				label: 'Regain a Recovery',
				disabled: props.hero.state.recoveriesUsed === 0,
				run: () => update(copy => copy.state.recoveriesUsed -= 1)
			}
		];

		const setHeroicResource = (featureID: string, value: number) => update(copy => {
			HeroLogic.getFeatures(copy, false)
				.map(f => f.feature)
				.filter(f => f.type === FeatureType.HeroicResource)
				.filter(f => f.id === featureID)
				.forEach(f => f.data.value = value);
		});

		const windedAt = HeroLogic.getWindedThreshold(props.hero);
		const deadAt = HeroLogic.getDeadThreshold(props.hero);
		// Position (0 - 100%) of a stamina value on the meter, which runs from the dead threshold to max
		const meterPos = (v: number) => {
			const span = maxStamina - deadAt;
			return span > 0 ? Math.max(0, Math.min(1, (v - deadAt) / span)) * 100 : 0;
		};
		const recoveriesLeft = maxRecoveries - props.hero.state.recoveriesUsed;
		const surgeDamage = Math.max(...[ Characteristic.Might, Characteristic.Agility, Characteristic.Reason, Characteristic.Intuition, Characteristic.Presence ].map(ch => HeroLogic.getCharacteristic(props.hero, ch)));

		return (
			<div className='stats-section nu-stats-section'>
				<div className='nu-vitals-band'>
					<div className='nu-vitals-chars'>
						<StatTiles
							hint='Tap a characteristic to roll a test'
							tiles={
								[ Characteristic.Might, Characteristic.Agility, Characteristic.Reason, Characteristic.Intuition, Characteristic.Presence ].map(ch => {
									const rollModifiers = getRollModifiers(ch);
									const potencyResistance = potencyResistances.get(ch) || 0;
									return {
										key: ch,
										label: ch,
										value: HeroLogic.getCharacteristic(props.hero, ch),
										suffix: potencyResistance ? `+${potencyResistance}` : undefined,
										extra: rollModifiers.length > 0 ? <RollModifierMarker modifier={rollModifiers[0]} multiple={rollModifiers.length > 1} /> : undefined,
										extraLabel: rollModifiers.length > 0 ? `Some ${ch} tests have a modifier; roll to see which` : undefined,
										onRoll: () => props.onSelectCharacteristic(ch)
									};
								})
							}
						/>
						<div className='nu-vitals-sub'>
							<span>Size <b>{FormatLogic.getSize(size)}</b></span>
							<span>{speedStr} <b>{speed.value}</b></span>
							<span>Stability <b>{HeroLogic.getStability(props.hero)}</b></span>
						</div>
					</div>
					<div className='nu-vitals-blocks'>
						<button type='button' className='nu-vitals-block nu-vitals-block--stamina' aria-label={`Stamina ${currentStamina} of ${maxStamina}, ${meterLabel}. Winded at ${windedAt}, dying at 0, dead at ${deadAt}. Open to take damage or regain stamina`} onClick={() => setPrompt('stamina')}>
							<span className='nu-vitals-caption'>Stamina</span>
							<span className='nu-vitals-value'>{formatStat(currentStamina)}<span className='nu-vitals-max'> / {maxStamina}</span></span>
							<span className='nu-vitals-line'>Temp <b>{temp}</b></span>
							{/* From the dead threshold to max, with ticks where dying (0) and winded start */}
							<span className='nu-vitals-meter-wrap' aria-hidden='true'>
								<span className={`nu-vitals-meter nu-vitals-meter--${meterState}`}>
									<span className='nu-vitals-meter-fill' style={{ width: `${meterPos(currentStamina)}%` }} />
									<span className='nu-vitals-meter-tick' style={{ left: `${meterPos(0)}%` }} />
									<span className='nu-vitals-meter-tick' style={{ left: `${meterPos(windedAt)}%` }} />
								</span>
								<span className='nu-vitals-meter-labels'>
									<span style={{ left: '0%' }}>{formatStat(deadAt)}</span>
									<span style={{ left: `${meterPos(0)}%` }}>0</span>
									<span style={{ left: `${meterPos(windedAt)}%` }}>{windedAt}</span>
									<span style={{ left: '100%' }}>{maxStamina}</span>
								</span>
							</span>
							<span className='nu-vitals-state'>{combatStateLabels[combatState]}</span>
						</button>
						<button type='button' className='nu-vitals-block' aria-label={`Recoveries ${recoveriesLeft} of ${maxRecoveries}, each restores ${HeroLogic.getRecoveryValue(props.hero)} stamina. Open to spend one`} onClick={() => setPrompt('recoveries')}>
							<span className='nu-vitals-caption'>Recoveries</span>
							<span className='nu-vitals-value'>{recoveriesLeft}<span className='nu-vitals-max'> / {maxRecoveries}</span></span>
							<span className='nu-vitals-line'>Restore <b>{HeroLogic.getRecoveryValue(props.hero)}</b> stamina</span>
						</button>
						{
							HeroLogic.getHeroicResources(props.hero).map(hr => (
								<div key={hr.id} className='nu-vitals-block nu-vitals-block--stepper'>
									<span className='nu-vitals-caption'>{hr.name}</span>
									<Stepper size='small' label={hr.name} value={hr.value} onChange={v => setHeroicResource(hr.id, v)} />
								</div>
							))
						}
						<div className='nu-vitals-block nu-vitals-block--stepper'>
							<span className='nu-vitals-caption'>Surges</span>
							<Stepper size='small' label='Surges' value={props.hero.state.surges} min={0} onChange={v => update(copy => copy.state.surges = v)} />
							<span className='nu-vitals-line'>1 = +{surgeDamage} damage</span>
							<span className='nu-vitals-line'>2 = potency +1</span>
						</div>
					</div>
				</div>
				<ValuePrompt open={prompt === 'stamina'} onClose={() => setPrompt(null)} title='Stamina' amountActions={staminaActions} />
				<ValuePrompt open={prompt === 'recoveries'} onClose={() => setPrompt(null)} title='Recoveries' menuActions={recoveryActions} />
				<StatsRow caption='Resources' onClick={() => props.onShowState(HeroModalType.Resources)}>
					<Statistic title='Victories' value={props.hero.state.victories} />
					<Statistic title='XP' value={props.hero.state.xp} suffix={xpSuffix} />
					<Statistic title='Renown' value={HeroLogic.getRenown(props.hero)} />
					<Statistic title='Wealth' value={HeroLogic.getWealth(props.hero)} />
					<Statistic title='Disengage' value={HeroLogic.getDisengage(props.hero)} />
					<Statistic title='Save' value={HeroLogic.getSaveThreshold(props.hero)} suffix={HeroLogic.getSaveBonus(props.hero) ? `+${HeroLogic.getSaveBonus(props.hero)}` : undefined} />
				</StatsRow>
			</div>
		);
	}

	return (
		<div className='stats-section'>
			<Flex gap={10}>
				{
					[ Characteristic.Might, Characteristic.Agility, Characteristic.Reason, Characteristic.Intuition, Characteristic.Presence ].map(ch => {
						const rollModifiers = getRollModifiers(ch);
						const potencyResistance = potencyResistances.get(ch) || 0;
						return (
							<StatsRow
								key={ch}
								caption={isSmall ? ch.substring(0, 1) : ch}
								captionExtra={rollModifiers.length > 0 ? <RollModifierMarker modifier={rollModifiers[0]} multiple={rollModifiers.length > 1} /> : null}
								onClick={() => props.onSelectCharacteristic(ch)}
								style={{ flex: '1 1 0' }}
							>
								<Statistic
									value={HeroLogic.getCharacteristic(props.hero, ch)}
									suffix={potencyResistance ? `+${potencyResistance}` : undefined}
								/>
							</StatsRow>
						);
					})
				}
			</Flex>
			{
				useRows ?
					<>
						<div className='selectable-row clickable' onClick={() => props.onShowState(HeroModalType.Resources)}>
							{
								HeroLogic.getHeroicResources(props.hero).map(hr => (
									<div key={hr.id}>{hr.name}: <b>{hr.value}</b></div>
								))
							}
							<div>Surges: <b>{props.hero.state.surges}</b></div>
							<div>Victories: <b>{props.hero.state.victories}</b></div>
							<div>XP: <b>{props.hero.state.xp}</b></div>
							<div>Renown: <b>{HeroLogic.getRenown(props.hero)}</b></div>
							<div>Wealth: <b>{HeroLogic.getWealth(props.hero)}</b></div>
						</div>
						<div className='selectable-row'>
							<div>Size: <b>{FormatLogic.getSize(size)}</b></div>
							<div>{speedStr}: <b>{speed.value}</b></div>
							<div>Stability: <b>{HeroLogic.getStability(props.hero)}</b></div>
							<div>Disengage: <b>{HeroLogic.getDisengage(props.hero)}</b></div>
							<div>Save: <b>{HeroLogic.getSaveThreshold(props.hero)}</b></div>
						</div>
						<div className='selectable-row clickable' onClick={() => props.onShowState(HeroModalType.Vitals)}>
							<div>Stamina: <b>{stamina}</b></div>
							<div>Recoveries: <b>{recoveries}</b></div>
							<div>Recovery Value: <b>{HeroLogic.getRecoveryValue(props.hero)}</b></div>
						</div>
					</>
					:
					<>
						<StatsRow caption='Resources' onClick={() => props.onShowState(HeroModalType.Resources)}>
							{
								HeroLogic.getHeroicResources(props.hero).map(hr => (
									<Statistic key={hr.id} title={hr.name} value={hr.value} />
								))
							}
							<Statistic title='Surges' value={props.hero.state.surges} />
							<Statistic title='Victories' value={props.hero.state.victories} />
							<Statistic title='XP' value={props.hero.state.xp} suffix={xpSuffix} />
							<Statistic title='Renown' value={HeroLogic.getRenown(props.hero)} />
							<Statistic title='Wealth' value={HeroLogic.getWealth(props.hero)} />
						</StatsRow>
						<Flex gap={10}>
							<StatsRow caption='Statistics' style={{ flex: '5 5 0' }}>
								<Statistic title='Size' value={size.value} suffix={sizeSuffix} />
								<Statistic title={speedStr} value={speed.value} suffix={speedSuffix} />
								<Statistic title='Stability' value={HeroLogic.getStability(props.hero)} />
								<Statistic title='Disengage' value={HeroLogic.getDisengage(props.hero)} />
								<Statistic title='Save' value={HeroLogic.getSaveThreshold(props.hero)} suffix={HeroLogic.getSaveBonus(props.hero) ? `+${HeroLogic.getSaveBonus(props.hero)}` : undefined} />
							</StatsRow>
							<StatsRow caption='Vitals' onClick={() => props.onShowState(HeroModalType.Vitals)} style={{ flex: '3 3 0' }}>
								<Statistic title='Stamina' value={stamina} suffix={staminaSuffix} />
								<Statistic title='Recoveries' value={recoveries} suffix={recoveriesSuffix} />
								<Statistic title='Recovery Value' value={HeroLogic.getRecoveryValue(props.hero)} />
							</StatsRow>
						</Flex>
					</>
			}
		</div>
	);
};
