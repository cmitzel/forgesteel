import { Feature, FeatureAncestryFeatureChoiceData } from '@/models/feature';
import { Select, Space } from 'antd';
import { ChoiceLogic } from '@/logic/choice-logic';
import { Empty } from '@/components/controls/empty/empty';
import { FeaturePanel } from '@/components/panels/elements/feature-panel/feature-panel';
import { Field } from '@/components/controls/field/field';
import { HeaderText } from '@/components/controls/header-text/header-text';
import { Hero } from '@/models/hero';
import { NumberSpin } from '@/components/controls/number-spin/number-spin';
import { Sourcebook } from '@/models/sourcebook';
import { Toggle } from '@/components/controls/toggle/toggle';
import { Utils } from '@/utils/utils';
import { useState } from 'react';

interface InfoProps {
	data: FeatureAncestryFeatureChoiceData;
	feature: Feature;
	hero?: Hero;
	sourcebooks?: Sourcebook[];
}

export const InfoAncestryFeatureChoice = (props: InfoProps) => {
	if (!props.data.selected) {
		return (
			<div className='ds-text'>A {props.data.value}pt ancestry feature.</div>
		);
	}

	return null;
};

interface EditProps {
	data: FeatureAncestryFeatureChoiceData;
	sourcebooks: Sourcebook[];
	setData: (data: FeatureAncestryFeatureChoiceData) => void;
}

export const EditAncestryFeatureChoice = (props: EditProps) => {
	const [ data, setData ] = useState<FeatureAncestryFeatureChoiceData>(Utils.copy(props.data));

	const setSourceCurrent = (value: boolean) => {
		const copy = Utils.copy(data);
		copy.source.current = value;
		setData(copy);
		props.setData(copy);
	};

	const setSourceFormer = (value: boolean) => {
		const copy = Utils.copy(data);
		copy.source.former = value;
		setData(copy);
		props.setData(copy);
	};

	const setValue = (value: number) => {
		const copy = Utils.copy(data);
		copy.value = value;
		setData(copy);
		props.setData(copy);
	};

	return (
		<Space orientation='vertical' style={{ width: '100%' }}>
			<HeaderText>Source</HeaderText>
			<Toggle label='Current ancestry' value={data.source.current} onChange={setSourceCurrent} />
			<Toggle label='Former ancestry' value={data.source.former} onChange={setSourceFormer} />
			<HeaderText>Value</HeaderText>
			<NumberSpin value={data.value} onChange={setValue} />
		</Space>
	);
};

interface ConfigProps {
	data: FeatureAncestryFeatureChoiceData;
	feature: Feature;
	hero: Hero;
	sourcebooks: Sourcebook[];
	setData: (data: FeatureAncestryFeatureChoiceData) => void;
}

export const ConfigAncestryFeatureChoice = (props: ConfigProps) => {
	const choice = ChoiceLogic.getAncestryFeatureOptions(props.data, props.feature.id, props.hero, props.sourcebooks);
	const sortedFeatures = choice.options;
	const currentFeatureIDs = choice.takenIDs;

	if (sortedFeatures.length === 0) {
		return (
			<Empty text='There are no options to choose for this feature.' />
		);
	}

	return (
		<Space orientation='vertical' style={{ width: '100%' }}>
			<Select
				style={{ width: '100%' }}
				status={!props.data.selected ? 'warning' : ''}
				allowClear={true}
				placeholder='Select a feature from an ancestry'
				options={sortedFeatures.map(f => ({ label: f.name, value: f.id, desc: f.description || f.type, disabled: currentFeatureIDs.includes(f.id) }))}
				optionRender={option => <Field disabled={option.data.disabled} label={option.data.label} value={option.data.desc} />}
				value={props.data.selected ? props.data.selected.id : null}
				onChange={value => {
					const dataCopy = Utils.copy(props.data);
					dataCopy.selected = sortedFeatures.find(f => f.id === value) || null;
					props.setData(dataCopy);
				}}
			/>
			{
				props.data.selected ?
					<FeaturePanel feature={props.data.selected} />
					: null
			}
		</Space>
	);
};
