import { Heading, Note } from '@/components/panels/new-ui/hero-sheet/hero-vitals';
import { Button } from 'antd';
import { CheckOutlined } from '@ant-design/icons';
import { ChoiceControl } from '@/components/panels/new-ui/elements/choice-control/choice-control';
import { FeatureData } from '@/models/feature';
import { Hero } from '@/models/hero';
import { HeroLogic } from '@/logic/hero-logic';
import { Sheet } from '@/components/controls/new-ui/sheet/sheet';
import { Sourcebook } from '@/models/sourcebook';
import { Utils } from '@/utils/utils';

import './conditional-sheet.scss';

interface Props {
	open: boolean;
	hero: Hero;
	sourcebooks: Sourcebook[];
	onChange: (hero: Hero) => void;
	onClose: () => void;
}

const signed = (value: number) => (value > 0 ? `+${value}` : `${value}`);

/**
 * Conditional features, from the hero sheet: what changes during play. Which kit's damage bonus applies (when the hero's
 * kits give different ones), then the toggles and the choices made in play, with the usual choice control.
 */
export const ConditionalSheet = (props: Props) => {
	const hero = props.hero;
	const bonuses = HeroLogic.getSelectableKitDamageBonuses(hero);
	const features = HeroLogic.getConditionalFeatures(hero).map(f => f.feature);

	const update = (change: (copy: Hero) => void) => {
		const copy = Utils.copy(hero);
		change(copy);
		props.onChange(copy);
	};

	const setData = (featureID: string, data: FeatureData) => update(copy => {
		const feature = HeroLogic.getFeatures(copy).map(f => f.feature).find(f => f.id === featureID);
		if (feature) {
			feature.data = data;
		}
	});

	return (
		<Sheet open={props.open} onClose={props.onClose} eyebrow='In play' title='Conditional features' foot={<Button block={true} onClick={props.onClose}>Done</Button>}>
			<div className='nu-vsheet'>
				<Note>{bonuses.length > 0 ? 'What changes during play: whose kit damage bonus you’re using, and features you switch on or choose as you go.' : 'Features you switch on or choose as you go.'}</Note>
				{
					bonuses.map(b => (
						<div key={b.type} className='nu-vsheet-group'>
							<Heading>{b.type === 'melee' ? 'Melee' : 'Ranged'} damage bonus</Heading>
							<div className='nu-cond-options' role='radiogroup' aria-label={`${b.type} damage bonus`}>
								{
									b.options.map(o => {
										const on = o === b.selected;
										return (
											<button
												key={o.kitIDs[0]}
												type='button'
												role='radio'
												aria-checked={on}
												className={on ? 'nu-cond-option nu-cond-option--on' : 'nu-cond-option'}
												onClick={() => update(copy => HeroLogic.setKitDamageBonus(copy, b.type, o.kitIDs[0]))}
											>
												<span className='nu-cond-option-value'>{signed(o.tier1)} / {signed(o.tier2)} / {signed(o.tier3)}</span>
												<span className='nu-cond-option-name'>{o.name}</span>
												{on ? <CheckOutlined className='nu-cond-option-check' /> : null}
											</button>
										);
									})
								}
							</div>
						</div>
					))
				}
				{features.map(f => <ChoiceControl key={f.id} feature={f} hero={hero} sourcebooks={props.sourcebooks} setData={setData} />)}
				{(bonuses.length === 0) && (features.length === 0) ? <Note>Nothing of this hero’s changes during play.</Note> : null}
			</div>
		</Sheet>
	);
};
