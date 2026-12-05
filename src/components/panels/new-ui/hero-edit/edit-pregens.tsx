import { Hero } from '@/models/hero';
import { PickerGroup } from '@/components/panels/new-ui/hero-edit/element-picker';
import { Pregen } from '@/models/pregen';
import { PregenData } from '@/data/pregen-data';
import { PregenLogic } from '@/logic/pregen-logic';
import { Sourcebook } from '@/models/sourcebook';
import { useMemo } from 'react';
import { useOptions } from '@/contexts/data-context';

import './edit-pregens.scss';

interface PreviewProps {
	pregen: Pregen;
	sourcebooks: Sourcebook[];
}

// What a premade example would fill in: its picks and characteristics
const PregenPreview = (props: PreviewProps) => {
	const options = useOptions();
	const hero = useMemo(() => PregenLogic.pregenToHero(props.pregen, props.sourcebooks, options), [ props.pregen, props.sourcebooks, options ]);
	const subclasses = hero.class?.subclasses.filter(sc => sc.selected).map(sc => sc.name) ?? [];
	const rows: [ string, string | undefined ][] = [
		[ 'Ancestry', hero.ancestry?.name ],
		[ 'Culture', hero.culture?.name ],
		[ 'Career', hero.career?.name ],
		[ 'Class', hero.class ? [ hero.class.name, ...subclasses ].join(' · ') : undefined ],
		[ 'Level', hero.class ? String(hero.class.level) : undefined ],
		[ 'Complication', hero.complication?.name ]
	];

	return (
		<div className='nu-pregen-preview'>
			<div className='nu-pregen-preview-name'>{props.pregen.name}</div>
			<dl>
				{
					rows.filter(([ , value ]) => !!value).map(([ label, value ]) => (
						<div key={label} className='nu-pregen-preview-row'>
							<dt>{label}</dt>
							<dd>{value}</dd>
						</div>
					))
				}
			</dl>
			<div className='nu-pregen-preview-chars'>
				{
					(hero.class?.characteristics ?? []).map(c => (
						<span key={c.characteristic}>{c.characteristic} <strong>{c.value >= 0 ? `+${c.value}` : `−${-c.value}`}</strong></span>
					))
				}
			</div>
		</div>
	);
};

/**
 * The book's premade example heroes, as picker groups: choosing one fills the hero in (PregenLogic.fillHero).
 */
export const getPregenGroups = (sourcebooks: Sourcebook[], choose: (pregen: Pregen) => void): PickerGroup[] => [
	{
		items: PregenData.getPregens().map(p => ({
			id: p.id,
			name: p.name,
			summary: p.description,
			element: p,
			preview: <PregenPreview pregen={p} sourcebooks={sourcebooks} />,
			onChoose: () => choose(p)
		}))
	}
];

// Whether a hero has anything an example would replace
export const hasPicks = (hero: Hero) => !!(hero.ancestry || hero.culture || hero.career || hero.class || hero.complication);
