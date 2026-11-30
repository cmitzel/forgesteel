import { Button, Flex, Popover, Segmented, Select, Space } from 'antd';
import { Feature, FeatureAbility, FeatureAncestryFeatureChoice, FeatureBonus, FeatureCharacteristicBonus, FeatureClassAbility, FeatureConditionImmunity, FeatureDamageModifier, FeatureData, FeatureFollower, FeatureMovementMode, FeaturePerk, FeaturePotencyResistance, FeatureProficiency, FeatureRollModifier, FeatureSize } from '@/models/feature';
import { Fragment, useState } from 'react';
import { Ability } from '@/models/ability';
import { AbilityEditPanel } from '@/components/panels/edit/ability-edit/ability-edit-panel';
import { Characteristic } from '@/enums/characteristic';
import { ConditionType } from '@/enums/condition-type';
import { ConfigFeature } from '@/components/features/feature';
import { CustomizationLogic } from '@/logic/customization-logic';
import { DamageModifierType } from '@/enums/damage-modifier-type';
import { DamageType } from '@/enums/damage-type';
import { DangerButton } from '@/components/controls/danger-button/danger-button';
import { EditPotencyResistance } from '@/components/features/feature-data/potency-resistance';
import { EditRollModifier } from '@/components/features/feature-data/roll-modifier';
import { Empty } from '@/components/controls/empty/empty';
import { Expander } from '@/components/controls/expander/expander';
import { FeatureField } from '@/enums/feature-field';
import { FeatureType } from '@/enums/feature-type';
import { Follower } from '@/models/follower';
import { FollowerEditPanel } from '@/components/panels/edit/follower-edit/follower-edit-panel';
import { HeaderText } from '@/components/controls/header-text/header-text';
import { Hero } from '@/models/hero';
import { HeroLogic } from '@/logic/hero-logic';
import { KitArmor } from '@/enums/kit-armor';
import { KitWeapon } from '@/enums/kit-weapon';
import { Modal } from '@/components/modals/modal/modal';
import { ModifierEditor } from '@/components/panels/edit/modifier-edit/modifier-edit-panel';
import { NumberSpin } from '@/components/controls/number-spin/number-spin';
import { PerkList } from '@/enums/perk-list';
import { PlusOutlined } from '@ant-design/icons';
import { Sourcebook } from '@/models/sourcebook';
import { SourcebookLogic } from '@/logic/sourcebook-logic';
import { TextInput } from '@/components/controls/text-input/text-input';
import { Utils } from '@/utils/utils';

import './hero-customize-modal.scss';

interface Props {
	hero: Hero;
	sourcebooks: Sourcebook[];
	onChange: (hero: Hero) => void;
	onClose: () => void;
}

export const HeroCustomizeModal = (props: Props) => {
	const [ hero, setHero ] = useState<Hero>(Utils.copy(props.hero));
	const [ menuOpen, setMenuOpen ] = useState<boolean>(false);

	const addFeature = (feature: Feature) => {
		const heroCopy = Utils.copy(hero);
		CustomizationLogic.add(heroCopy, feature);
		setHero(heroCopy);
		props.onChange(heroCopy);
	};

	const deleteFeature = (feature: Feature) => {
		const heroCopy = Utils.copy(hero);
		CustomizationLogic.remove(heroCopy, feature.id);
		setHero(heroCopy);
		props.onChange(heroCopy);
	};

	const setFeature = (featureID: string, feature: Feature) => {
		const heroCopy = Utils.copy(hero);
		// Renamed to match its values, where its name says what it does
		CustomizationLogic.replace(heroCopy, { ...feature, id: featureID });
		setHero(heroCopy);
		props.onChange(heroCopy);
	};

	const setFeatureData = (featureID: string, data: FeatureData) => {
		const heroCopy = Utils.copy(hero);
		const feature = HeroLogic.getFeatures(heroCopy)
			.map(f => f.feature)
			.find(f => f.id === featureID);
		if (feature) {
			feature.data = data;
		}
		setHero(heroCopy);
		props.onChange(heroCopy);
	};

	const getMenu = () => {
		return (
			<Popover
				trigger='click'
				content={
					<Space orientation='vertical'>
						{
							CustomizationLogic.getKindGroups().map(g => (
								<Fragment key={g.group}>
									<HeaderText level={3}>{g.group}</HeaderText>
									<div className='customize-option-section'>
										{
											g.kinds.map(k => (
												<Button
													key={k.id}
													block={true}
													onClick={() => {
														setMenuOpen(false);
														addFeature(k.create());
													}}
												>
													{k.name}
												</Button>
											))
										}
									</div>
								</Fragment>
							))
						}
					</Space>
				}
				open={menuOpen}
				onOpenChange={setMenuOpen}
			>
				<Button type='text' icon={<PlusOutlined />} />
			</Popover>
		);
	};

	const getEditSection = (feature: Feature) => {
		const setValue = (value: number) => {
			const copy = Utils.copy(feature) as FeatureAncestryFeatureChoice;
			copy.data.value = value;
			copy.data.selected = null;
			setFeature(feature.id, copy);
		};

		const setCharacteristic = (value: Characteristic) => {
			const copy = Utils.copy(feature) as FeatureCharacteristicBonus;
			copy.data.characteristic = value;
			setFeature(feature.id, copy);
		};

		const setCharacteristicBonus = (value: number) => {
			const copy = Utils.copy(feature) as FeatureCharacteristicBonus;
			copy.data.value = value;
			setFeature(feature.id, copy);
		};

		const setValueField = (value: FeatureField) => {
			const copy = Utils.copy(feature) as FeatureBonus;
			copy.data.field = value;
			setFeature(feature.id, copy);
		};

		const setValueBonus = (value: number) => {
			const copy = Utils.copy(feature) as FeatureBonus;
			copy.data.value = value;
			setFeature(feature.id, copy);
		};

		const setValuePerLevel = (value: number) => {
			const copy = Utils.copy(feature) as FeatureBonus;
			copy.data.valuePerLevel = value;
			setFeature(feature.id, copy);
		};

		const setValuePerEchelon = (value: number) => {
			const copy = Utils.copy(feature) as FeatureBonus;
			copy.data.valuePerEchelon = value;
			setFeature(feature.id, copy);
		};

		const setValueCharacteristics = (value: Characteristic[]) => {
			const copy = Utils.copy(feature) as FeatureBonus;
			copy.data.valueCharacteristics = value;
			setFeature(feature.id, copy);
		};

		const setDamageModifierDamageType = (value: DamageType) => {
			const copy = Utils.copy(feature) as FeatureDamageModifier;
			copy.data.modifiers[0].damageType = value;
			setFeature(feature.id, copy);
		};

		const setDamageModifierType = (value: DamageModifierType) => {
			const copy = Utils.copy(feature) as FeatureDamageModifier;
			copy.data.modifiers[0].type = value;
			setFeature(feature.id, copy);
		};

		const setDamageModifierBonus = (value: number) => {
			const copy = Utils.copy(feature) as FeatureDamageModifier;
			copy.data.modifiers[0].value = value;
			setFeature(feature.id, copy);
		};

		const setDamageModifierValuePerLevel = (value: number) => {
			const copy = Utils.copy(feature) as FeatureDamageModifier;
			copy.data.modifiers[0].valuePerLevel = value;
			setFeature(feature.id, copy);
		};

		const setDamageModifierValuePerEchelon = (value: number) => {
			const copy = Utils.copy(feature) as FeatureDamageModifier;
			copy.data.modifiers[0].valuePerEchelon = value;
			setFeature(feature.id, copy);
		};

		const setDamageModifierCharacteristics = (value: Characteristic[]) => {
			const copy = Utils.copy(feature) as FeatureDamageModifier;
			copy.data.modifiers[0].valueCharacteristics = value;
			setFeature(feature.id, copy);
		};

		const setClassID = (value: string) => {
			const copy = Utils.copy(feature) as FeatureClassAbility;
			copy.data.classID = value === '' ? undefined : value;
			copy.data.selectedIDs = [];
			setFeature(feature.id, copy);
		};

		const setCost = (value: number | 'signature') => {
			const copy = Utils.copy(feature) as FeatureClassAbility;
			copy.data.cost = value;
			copy.data.selectedIDs = [];
			setFeature(feature.id, copy);
		};

		const setConditionTypes = (value: ConditionType[]) => {
			const copy = Utils.copy(feature) as FeatureConditionImmunity;
			copy.data.conditions = value;
			setFeature(feature.id, copy);
		};

		const setFollower = (value: Follower) => {
			const copy = Utils.copy(feature) as FeatureFollower;
			copy.data.follower = value;
			setFeature(feature.id, copy);
		};

		const setMovementMode = (value: string) => {
			const copy = Utils.copy(feature) as FeatureMovementMode;
			copy.data.mode = value;
			setFeature(feature.id, copy);
		};

		const setPerkLists = (value: PerkList[]) => {
			const copy = Utils.copy(feature) as FeaturePerk;
			copy.data.lists = value;
			copy.data.selected = [];
			setFeature(feature.id, copy);
		};

		const setAbility = (value: Ability) => {
			const copy = Utils.copy(feature) as FeatureAbility;
			copy.data.ability = value;
			setFeature(feature.id, copy);
		};

		const setCustomAncestryID = (value: string) => {
			const copy = Utils.copy(feature) as FeatureAncestryFeatureChoice;
			copy.data.source.customID = value;
			copy.data.selected = null;
			setFeature(feature.id, copy);
		};

		const setProficiencyWeapons = (value: KitWeapon[]) => {
			const copy = Utils.copy(feature) as FeatureProficiency;
			copy.data.weapons = value;
			setFeature(feature.id, copy);
		};

		const setProficiencyArmor = (value: KitArmor[]) => {
			const copy = Utils.copy(feature) as FeatureProficiency;
			copy.data.armor = value;
			setFeature(feature.id, copy);
		};

		const setSizeValue = (value: number) => {
			const copy = Utils.copy(feature) as FeatureSize;
			copy.data.size.value = value;
			copy.data.size.mod = value === 1 ? 'M' : '';
			setFeature(feature.id, copy);
		};

		const setSizeMod = (value: 'T' | 'S' | 'M' | 'L') => {
			const copy = Utils.copy(feature) as FeatureSize;
			copy.data.size.mod = value;
			setFeature(feature.id, copy);
		};

		switch (feature.type) {
			case FeatureType.Ability:
				return (
					<Expander title='Ability Editor'>
						<AbilityEditPanel ability={feature.data.ability} onChange={setAbility} />
					</Expander>
				);
			case FeatureType.AncestryFeatureChoice:
				return (
					<div>
						<HeaderText>Ancestry</HeaderText>
						<Select
							style={{ width: '100%' }}
							placeholder='Select ancestry'
							options={[ null, ...SourcebookLogic.getAncestries(props.sourcebooks) ].map(o => ({ value: o ? o.id : '', label: o ? o.name : 'Your ancestry' }))}
							optionRender={option => <div className='ds-text'>{option.data.label}</div>}
							value={feature.data.source.customID}
							onChange={setCustomAncestryID}
						/>
						<HeaderText>Point Cost</HeaderText>
						<NumberSpin min={1} max={2} value={feature.data.value} onChange={setValue} />
					</div>
				);
			case FeatureType.Bonus:
				return (
					<Space orientation='vertical' style={{ width: '100%' }}>
						<HeaderText>Field</HeaderText>
						<Select
							style={{ width: '100%' }}
							placeholder='Select field'
							options={CustomizationLogic.bonusFields.map(o => ({ value: o }))}
							optionRender={option => <div className='ds-text'>{option.data.value}</div>}
							value={feature.data.field}
							onChange={setValueField}
						/>
						<HeaderText>Value</HeaderText>
						<ModifierEditor
							modifier={feature.data}
							setValue={setValueBonus}
							setValuePerLevel={setValuePerLevel}
							setValuePerEchelon={setValuePerEchelon}
							setValueCharacteristics={setValueCharacteristics}
						/>
					</Space>
				);
			case FeatureType.CharacteristicBonus:
				return (
					<div>
						<HeaderText>Characteristic</HeaderText>
						<Select
							style={{ width: '100%' }}
							placeholder='Select characteristic'
							options={CustomizationLogic.characteristics.map(o => ({ value: o }))}
							optionRender={option => <div className='ds-text'>{option.data.value}</div>}
							value={feature.data.characteristic}
							onChange={setCharacteristic}
						/>
						<HeaderText>Value</HeaderText>
						<NumberSpin label='Value' min={0} value={feature.data.value} onChange={setCharacteristicBonus} />
					</div>
				);
			case FeatureType.ClassAbility:
				return (
					<div>
						<HeaderText>Class</HeaderText>
						<Select
							style={{ width: '100%' }}
							allowClear={!!feature.data.classID}
							placeholder='Select class'
							options={[ { id: '', name: 'Your Class', description: 'An ability from your own class.' }, ...SourcebookLogic.getClasses(props.sourcebooks) ].map(o => ({ value: o.id, label: o.name, description: o.description }))}
							optionRender={option => <div className='ds-text'>{option.data.label}</div>}
							value={feature.data.classID || ''}
							onChange={setClassID}
						/>
						<HeaderText>Ability Cost</HeaderText>
						<Flex align='center' justify='center'>
							<Segmented<'signature' | number>
								options={CustomizationLogic.abilityCosts}
								value={feature.data.cost}
								onChange={setCost}
							/>
						</Flex>
					</div>
				);
			case FeatureType.ConditionImmunity:
				return (
					<Select
						style={{ width: '100%' }}
						placeholder='Select condition'
						mode='multiple'
						options={CustomizationLogic.conditions.map(o => ({ value: o }))}
						optionRender={option => <div className='ds-text'>{option.data.value}</div>}
						value={feature.data.conditions}
						onChange={setConditionTypes}
					/>
				);
			case FeatureType.DamageModifier:
				return (
					<Space orientation='vertical' style={{ width: '100%' }}>
						<HeaderText>Modifier</HeaderText>
						<Select
							style={{ width: '100%' }}
							placeholder='Select field'
							options={CustomizationLogic.damageTypes.map(o => ({ value: o }))}
							optionRender={option => <div className='ds-text'>{option.data.value}</div>}
							value={feature.data.modifiers[0].damageType}
							onChange={setDamageModifierDamageType}
						/>
						<Segmented
							block={true}
							options={[ DamageModifierType.Immunity, DamageModifierType.Weakness ].map(o => ({ label: o, value: o }))}
							value={feature.data.modifiers[0].type}
							onChange={setDamageModifierType}
						/>
						<HeaderText>Value</HeaderText>
						<ModifierEditor
							modifier={feature.data.modifiers[0]}
							setValue={setDamageModifierBonus}
							setValuePerLevel={setDamageModifierValuePerLevel}
							setValuePerEchelon={setDamageModifierValuePerEchelon}
							setValueCharacteristics={setDamageModifierCharacteristics}
						/>
					</Space>
				);
			case FeatureType.Follower:
				return (
					<Expander title='Customize'>
						<FollowerEditPanel follower={feature.data.follower} sourcebooks={props.sourcebooks} onChange={setFollower} />
					</Expander>
				);
			case FeatureType.MovementMode:
				return (
					<div>
						<HeaderText>Name</HeaderText>
						<TextInput
							status={feature.data.mode === '' ? 'warning' : ''}
							placeholder='Mode'
							allowClear={true}
							value={feature.data.mode}
							onChange={setMovementMode}
						/>
					</div>
				);
			case FeatureType.Perk:
				return (
					<div>
						<HeaderText>Perk List</HeaderText>
						<Select
							style={{ width: '100%' }}
							mode='multiple'
							allowClear={true}
							placeholder='List'
							options={CustomizationLogic.perkLists.map(pl => ({ label: pl, value: pl }))}
							optionRender={option => <div className='ds-text'>{option.data.label}</div>}
							value={feature.data.lists}
							onChange={setPerkLists}
						/>
					</div>
				);
			case FeatureType.Proficiency:
				return (
					<div>
						<HeaderText>Weapons</HeaderText>
						<Select
							style={{ width: '100%' }}
							placeholder='Weapons'
							mode='tags'
							allowClear={true}
							options={CustomizationLogic.weapons.map(option => ({ value: option }))}
							optionRender={option => <div className='ds-text'>{option.data.value}</div>}
							value={feature.data.weapons}
							onChange={setProficiencyWeapons}
						/>
						<HeaderText>Armor</HeaderText>
						<Select
							style={{ width: '100%' }}
							placeholder='Armor'
							mode='tags'
							allowClear={true}
							options={CustomizationLogic.armor.map(option => ({ value: option }))}
							optionRender={option => <div className='ds-text'>{option.data.value}</div>}
							value={feature.data.armor}
							onChange={setProficiencyArmor}
						/>
					</div>
				);
			case FeatureType.PotencyResistance:
				return (
					<EditPotencyResistance
						data={feature.data}
						sourcebooks={props.sourcebooks}
						setData={data => {
							const copy = Utils.copy(feature) as FeaturePotencyResistance;
							copy.data = data;
							setFeature(feature.id, copy);
						}}
					/>
				);
			case FeatureType.RollModifier:
				return (
					<EditRollModifier
						data={feature.data}
						sourcebooks={props.sourcebooks}
						setData={data => {
							const copy = Utils.copy(feature) as FeatureRollModifier;
							copy.data = data;
							setFeature(feature.id, copy);
						}}
					/>
				);
			case FeatureType.Size:
				return (
					<div>
						<HeaderText>Size</HeaderText>
						<NumberSpin min={1} max={10} value={feature.data.size.value} onChange={setSizeValue} />
						{
							feature.data.size.value === 1 ?
								<>
									<HeaderText>Modifier</HeaderText>
									<Segmented
										block={true}
										placeholder='Modifier'
										options={[ 'T', 'S', 'M', 'L' ]}
										value={feature.data.size.mod || 'M'}
										onChange={setSizeMod}
									/>
								</>
								: null
						}
					</div>
				);
		}

		return null;
	};

	return (
		<Modal
			content={
				<div className='hero-customize-modal'>
					<HeaderText extra={getMenu()}>
						Customize
					</HeaderText>
					<Space orientation='vertical' style={{ width: '100%' }}>
						{
							CustomizationLogic.getCustomizations(hero)
								.map(f => (
									<Expander
										key={f.id}
										title={f.name}
										extra={[
											<DangerButton key='delete' mode='clear' onConfirm={() => deleteFeature(f)} />
										]}
									>
										{getEditSection(f)}
										<ConfigFeature
											feature={f}
											hero={hero}
											sourcebooks={props.sourcebooks}
											setData={data => setFeatureData(f.id, data)}
										/>
									</Expander>
								))
						}
						{
							CustomizationLogic.getCustomizations(hero).length === 0 ?
								<Empty text='You have no customizations.' />
								: null
						}
					</Space>
				</div>
			}
			onClose={props.onClose}
		/>
	);
};
