import { Button, Upload } from 'antd';
import { PickerItem, summarise } from '@/components/panels/new-ui/hero-edit/element-picker';
import { ExtensionLogic } from '@/logic/extension-logic';
import { FlowBlock } from '@/components/panels/new-ui/hero-edit/element-flow';
import { Hero } from '@/models/hero';
import { HeroLogic } from '@/logic/hero-logic';
import { PickDialog } from '@/components/panels/new-ui/hero-edit/pick-prompt';
import { PickedRow } from '@/components/panels/new-ui/elements/choice-control/picked-row';
import { Sourcebook } from '@/models/sourcebook';
import { SourcebookLogic } from '@/logic/sourcebook-logic';
import { TextPreview } from '@/components/panels/new-ui/elements/choice-control/choice-control';
import { UploadOutlined } from '@ant-design/icons';
import { useState } from 'react';

import './edit-options.scss';

interface Props {
	hero: Hero;
	// Every sourcebook, to choose from
	sourcebooks: Sourcebook[];
	// The hero's sourcebooks, whose extensions the hero could use
	heroSourcebooks: Sourcebook[];
	setSourcebookIDs: (sourcebookIDs: string[]) => void;
	importSourcebook: (sourcebook: Sourcebook) => void;
	setExtensionIDs: (extensionIDs: string[]) => void;
}

type Dialog = 'sourcebooks' | 'extensions';

// The names of what's in use, or "None"
const listNames = (names: string[]) => (names.length > 0 ? names.join(' · ') : 'None');

// Adds the ID, or takes it out
const toggled = (ids: string[], id: string) => (ids.includes(id) ? ids.filter(i => i !== id) : [ ...ids, id ]);

/**
 * Which sourcebooks the hero uses and which extensions it takes, at the top of the editor's General section (tutorial
 * mode is a play setting, in the hero sheet's menu). Each is a summary row whose Change opens the picker, picking several at once.
 */
export const EditSourcebooks = (props: Props) => {
	const [ dialog, setDialog ] = useState<Dialog | null>(null);
	const [ importError, setImportError ] = useState<boolean>(false);
	const { hero } = props;

	// Sourcebooks
	const sourcebookGroups = SourcebookLogic.getSourcebooksByType(props.sourcebooks);
	const choosable = sourcebookGroups.flatMap(g => g.sourcebooks);
	const inUse = choosable.filter(sb => hero.sourcebookIDs.includes(sb.id));
	const sourcebookItem = (sb: Sourcebook): PickerItem => ({
		id: sb.id,
		name: sb.name || 'Unnamed sourcebook',
		summary: summarise(sb.description),
		element: sb,
		preview: <TextPreview name={sb.name || 'Unnamed sourcebook'} description={sb.description} meta={`${sb.type} sourcebook`} />,
		onChoose: () => props.setSourcebookIDs(toggled(hero.sourcebookIDs, sb.id))
	});

	// Extensions
	const extensions = ExtensionLogic.getExtensionsFor(HeroLogic.getExtensionTargetIDs(hero), props.heroSourcebooks);
	const extensionLine = (a: (typeof extensions)[number]) => `${ExtensionLogic.getTarget(a.extension, props.heroSourcebooks)?.element.name || 'Unknown'} · ${a.sourcebook.name || 'Unnamed sourcebook'}`;
	const extensionItems: PickerItem[] = extensions.map(a => ({
		id: a.extension.id,
		name: a.extension.name || 'Unnamed extension',
		summary: extensionLine(a),
		element: a.extension,
		preview: <TextPreview name={a.extension.name || 'Unnamed extension'} description={a.extension.description} meta={extensionLine(a)} />,
		onChoose: () => props.setExtensionIDs(toggled(hero.extensionIDs, a.extension.id))
	}));
	const extensionsOn = extensions.filter(a => hero.extensionIDs.includes(a.extension.id));

	return (
		<div className='nu-edit-options'>
			<FlowBlock title='Sourcebooks'>
				<PickedRow
					name={listNames(inUse.map(sb => sb.name || 'Unnamed sourcebook'))}
					text='Sourcebooks'
					summary={`${inUse.length} of ${choosable.length} in use`}
					onChange={() => setDialog('sourcebooks')}
				/>
				<div className='nu-options-import'>
					<span className='nu-options-intro'>Have a homebrew sourcebook that isn't listed?</span>
					<Upload
						accept='.drawsteel-sourcebook,.ds-sourcebook'
						showUploadList={false}
						beforeUpload={file => {
							setImportError(false);
							file
								.text()
								.then(text => props.importSourcebook(SourcebookLogic.fromImportedText(text)))
								.catch(() => setImportError(true));
							return false;
						}}
					>
						<Button icon={<UploadOutlined />}>Import a sourcebook</Button>
					</Upload>
				</div>
				{importError ? <div className='nu-options-error' role='alert'>That file couldn't be read as a sourcebook.</div> : null}
			</FlowBlock>
			{
				// Only when a sourcebook extends something the hero has
				extensions.length > 0 ?
					<FlowBlock title='Extensions'>
						<PickedRow
							name={listNames(extensionsOn.map(a => a.extension.name || 'Unnamed extension'))}
							text='Extensions'
							summary={`${extensionsOn.length} of ${extensions.length} in use`}
							onChange={() => setDialog('extensions')}
						/>
					</FlowBlock>
					: null
			}
			<PickDialog
				open={dialog === 'sourcebooks'}
				title='Sourcebooks'
				description='The books this hero can use content from.'
				multiple={true}
				groups={sourcebookGroups.map(g => ({ label: g.type, items: g.sourcebooks.map(sourcebookItem) }))}
				pickedIDs={hero.sourcebookIDs}
				onClose={() => setDialog(null)}
			/>
			<PickDialog
				open={dialog === 'extensions'}
				title='Extensions'
				description='Homebrew extensions add to or change official content. This hero only uses the ones picked here.'
				multiple={true}
				groups={[ { items: extensionItems } ]}
				pickedIDs={hero.extensionIDs}
				onClose={() => setDialog(null)}
			/>
		</div>
	);
};
