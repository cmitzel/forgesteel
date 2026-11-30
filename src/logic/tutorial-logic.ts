import { TutorialMode } from '@/enums/tutorial-mode';

export class TutorialLogic {
	// Tutorial mode's stages, in order, with what the hero can't use yet at each
	static stages: { mode: TutorialMode, name: string, restrictions: string[] }[] = [
		{
			mode: TutorialMode.Stage1,
			name: 'Stage 1',
			restrictions: [
				'No triggered action abilities',
				'No abilities with a heroic resource cost',
				'No disengage bonus',
				'No perks'
			]
		},
		{
			mode: TutorialMode.Stage2,
			name: 'Stage 2',
			restrictions: [
				'No abilities with a heroic resource cost of more than 3',
				'No perks'
			]
		},
		{
			mode: TutorialMode.Stage3,
			name: 'Stage 3',
			restrictions: [
				'No perks'
			]
		}
	];
}
