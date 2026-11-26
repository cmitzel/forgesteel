import { ConditionType } from '@/enums/condition-type';

import bleedingIcon from '@/assets/icons/conditions/bleeding.svg';
import customIcon from '@/assets/icons/conditions/custom.svg';
import dazedIcon from '@/assets/icons/conditions/dazed.svg';
import frightenedIcon from '@/assets/icons/conditions/frightened.svg';
import grabbedIcon from '@/assets/icons/conditions/grabbed.svg';
import proneIcon from '@/assets/icons/conditions/prone.svg';
import restrainedIcon from '@/assets/icons/conditions/restrained.svg';
import slowedIcon from '@/assets/icons/conditions/slowed.svg';
import tauntedIcon from '@/assets/icons/conditions/taunted.svg';
import weakenedIcon from '@/assets/icons/conditions/weakened.svg';

import './condition-icon.scss';

// Icons from game-icons.net (CC BY 3.0); credits in src/assets/icons/License.txt
const icons: Record<ConditionType, string> = {
	[ConditionType.Bleeding]: bleedingIcon,
	[ConditionType.Dazed]: dazedIcon,
	[ConditionType.Frightened]: frightenedIcon,
	[ConditionType.Grabbed]: grabbedIcon,
	[ConditionType.Prone]: proneIcon,
	[ConditionType.Restrained]: restrainedIcon,
	[ConditionType.Slowed]: slowedIcon,
	[ConditionType.Taunted]: tauntedIcon,
	[ConditionType.Weakened]: weakenedIcon,
	[ConditionType.Custom]: customIcon,
	[ConditionType.Quick]: customIcon
};

export const getConditionIcon = (type: ConditionType) => icons[type] ?? customIcon;

/**
 * A condition's icon, drawn as a mask so it takes the surrounding text colour.
 * Decorative: put the condition's name in text or an aria-label beside it.
 */
export const ConditionIcon = (props: { type: ConditionType, size?: number }) => {
	const url = `url("${getConditionIcon(props.type)}")`;
	return (
		<span
			className='nu-condition-icon'
			aria-hidden='true'
			style={{ maskImage: url, WebkitMaskImage: url, width: props.size, height: props.size }}
		/>
	);
};
