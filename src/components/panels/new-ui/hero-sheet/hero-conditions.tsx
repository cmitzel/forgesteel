import { Button, Select } from 'antd';
import { ConditionEndType, ConditionType } from '@/enums/condition-type';
import { Facts, Heading, Note } from '@/components/panels/new-ui/hero-sheet/hero-vitals';
import { Glyph, damageTypeGlyph } from '@/components/controls/new-ui/glyph/glyphs';
import { Collections } from '@/utils/collections';
import { ConditionExtractionLogic } from '@/logic/condition-extraction-logic';
import { ConditionIcon } from '@/components/controls/new-ui/condition-icon/condition-icon';
import { ConditionLogic } from '@/logic/condition-logic';
import { DamageModifierType } from '@/enums/damage-modifier-type';
import { DeleteOutlined } from '@ant-design/icons';
import { GlyphIcon } from '@/components/controls/new-ui/glyph/glyph-icon';
import { Hero } from '@/models/hero';
import { HeroLogic } from '@/logic/hero-logic';
import { HeroSheetUILogic } from '@/logic/hero-sheet-ui-logic';
import { RulesPage } from '@/enums/rules-page';
import { Sourcebook } from '@/models/sourcebook';
import { Utils } from '@/utils/utils';
import { useState } from 'react';

const standardConditions = Object.values(ConditionType).filter(c => (c !== ConditionType.Custom) && (c !== ConditionType.Quick));
const endTypes = [ ConditionEndType.EndOfTurn, ConditionEndType.SaveEnds, ConditionEndType.UntilRemoved ];

interface Props {
	hero: Hero;
	onChangeHero: (hero: Hero) => void;
}

const useUpdate = (props: Props) => (change: (copy: Hero) => void) => {
	const copy = Utils.copy(props.hero);
	change(copy);
	props.onChangeHero(copy);
};

/**
 * The conditions table, as on the printed sheet: a row per condition with its icon,
 * and a ◇ toggle for each way it can end. Then custom conditions and the save note.
 */
export const HeroConditionsTable = (props: Props) => {
	const hero = props.hero;
	const update = useUpdate(props);
	const immune = HeroLogic.getConditionImmunities(hero);
	const others = hero.state.conditions.filter(c => (c.type === ConditionType.Custom) || (c.type === ConditionType.Quick));
	const saveBonus = HeroLogic.getSaveBonus(hero);

	return (
		<>
			{/* Scrolls sideways in its own box when the columns don't fit, instead of squeezing them */}
			<div className='nu-conditions-scroll'>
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
										<th scope='row'><ConditionIcon type={type} />{type}</th>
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
			</div>
			{
				others.length > 0 ?
					<div className='nu-custom-conditions'>
						{
							others.map(c => (
								<div key={c.id} className='nu-custom-condition'>
									<ConditionIcon type={c.type} />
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
				* Save ends: roll 1d10 at the end of your turn; {HeroLogic.getSaveThreshold(hero)} or higher removes it{saveBonus ? ` (+${saveBonus} to the roll)` : ''}.
			</Note>
		</>
	);
};

/**
 * Beside the table: immunities, weaknesses, conditions the hero can't have, conditions the hero inflicts.
 */
export const HeroConditionDefences = (props: { hero: Hero, sourcebooks: Sourcebook[], onShowReference: (page: RulesPage) => void }) => {
	const hero = props.hero;
	const immune = HeroLogic.getConditionImmunities(hero);
	const damageModifiers = HeroLogic.getDamageModifiers(hero);
	// Each with its damage type's icon (DS Community Glyphs+) where it has one
	const list = (type: DamageModifierType) => {
		const mods = damageModifiers.filter(dm => dm.modifierType === type);
		if (mods.length === 0) {
			return 'None';
		}
		return mods.map((dm, n) => {
			const glyph = damageTypeGlyph(dm.damageType);
			return (
				<span key={n} className='nu-damage-mod'>
					{n > 0 ? ', ' : null}
					{glyph ? <><GlyphIcon glyph={glyph} font='community' />{' '}</> : null}
					{dm.damageType} {dm.value}
				</span>
			);
		});
	};
	const inflicted = Collections.distinct(ConditionExtractionLogic.getConditionsForHero(hero, props.sourcebooks), c => c.name);

	return (
		<>
			<Facts
				rows={[
					{ label: <><GlyphIcon glyph={Glyph.damageImmunity} className='nu-defence-icon' /> Immunities</>, value: list(DamageModifierType.Immunity) },
					{ label: <><GlyphIcon glyph={Glyph.damageWeakness} className='nu-defence-icon' /> Weaknesses</>, value: list(DamageModifierType.Weakness) },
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
			<Button className='nu-conditions-rules' type='link' onClick={() => props.onShowReference(RulesPage.Conditions)}>
				Condition rules
			</Button>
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
		<div className='nu-vsheet-amount nu-custom-condition-add'>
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
