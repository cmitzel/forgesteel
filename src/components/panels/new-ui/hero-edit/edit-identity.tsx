import { AutoComplete, Button, Popover, Upload } from 'antd';
import { CameraOutlined, CheckOutlined, DeleteOutlined, EditOutlined, FolderOutlined } from '@ant-design/icons';
import { Collections } from '@/utils/collections';
import { Hero } from '@/models/hero';
import { NameSuggest } from '@/components/panels/new-ui/hero-edit/name-suggest';
import { Portrait } from '@/components/controls/new-ui/portrait/portrait';
import { TokenLogic } from '@/logic/token-logic';
import { Utils } from '@/utils/utils';
import { useHeroes } from '@/contexts/data-context';
import { useState } from 'react';

import './edit-identity.scss';

// Reads a chosen image, shrinks it, and hands it on. Returning false stops antd uploading the file anywhere
const readPicture = (file: File, setPicture: (value: string) => void) => {
	const reader = new FileReader();
	reader.onload = async progress => {
		if (progress.target) {
			setPicture(await Utils.getResizedImage(progress.target.result as string));
		}
	};
	reader.readAsDataURL(file);
	return false;
};

/**
 * The hero's portrait in the editor header. With no picture, clicking chooses one; with one, a small menu offers change or remove.
 */
export const EditPortrait = (props: { hero: Hero, size: number, setPicture: (value: string | null) => void }) => {
	if (props.hero.picture) {
		return (
			<Popover
				trigger='click'
				placement='bottomLeft'
				content={
					<div className='nu-edit-portrait-menu'>
						<Upload accept='.png,.webp,.gif,.jpg,.jpeg,.svg' showUploadList={false} beforeUpload={file => readPicture(file, props.setPicture)}>
							<Button type='text' icon={<CameraOutlined />}>Change portrait</Button>
						</Upload>
						<Button type='text' danger={true} icon={<DeleteOutlined />} onClick={() => props.setPicture(null)}>Remove portrait</Button>
					</div>
				}
			>
				<button type='button' className='nu-edit-portrait' aria-label='Portrait options' title='Portrait'>
					<Portrait token={TokenLogic.fromHero(props.hero)} size={props.size} />
					<span className='nu-edit-portrait-badge' aria-hidden='true'><CameraOutlined /></span>
				</button>
			</Popover>
		);
	}

	return (
		<Upload accept='.png,.webp,.gif,.jpg,.jpeg,.svg' showUploadList={false} beforeUpload={file => readPicture(file, props.setPicture)}>
			<button type='button' className='nu-edit-portrait' aria-label='Choose a portrait' title='Choose a portrait'>
				<Portrait token={TokenLogic.fromHero(props.hero)} size={props.size} />
				<span className='nu-edit-portrait-badge' aria-hidden='true'><CameraOutlined /></span>
			</button>
		</Upload>
	);
};

interface EditNameProps {
	hero: Hero;
	setName: (value: string) => void;
}

/**
 * The hero's name as the editor's title, with an Edit button that turns it into a field in place.
 * The name suggestions button sits inside the field. An unnamed hero starts in the field.
 */
export const EditableName = (props: EditNameProps) => {
	const [ editing, setEditing ] = useState<boolean>(false);
	const open = editing || !props.hero.name;

	if (!open) {
		return (
			<div className='nu-edit-name'>
				<h1 className='nu-page-toolbar-title'>{props.hero.name}</h1>
				<Button type='text' icon={<EditOutlined />} aria-label='Edit name' title='Edit name' onClick={() => setEditing(true)} />
			</div>
		);
	}

	// Leaving on blur would close the field before a suggestion click lands, so Enter, Esc and Done close it instead
	return (
		<div className='nu-edit-name'>
			<div className='nu-edit-name-field'>
				<input
					className='nu-edit-name-input'
					type='text'
					aria-label='Hero name'
					placeholder='Name your hero'
					spellCheck={false}
					autoFocus={editing}
					value={props.hero.name}
					onChange={e => props.setName(e.target.value)}
					onKeyDown={e => {
						if (e.key === 'Enter' || e.key === 'Escape') {
							setEditing(false);
						}
					}}
				/>
				<NameSuggest onSelect={props.setName} />
			</div>
			{
				editing && props.hero.name ?
					<Button type='text' icon={<CheckOutlined />} aria-label='Done' title='Done' onClick={() => setEditing(false)} />
					: null
			}
		</div>
	);
};

interface EditFolderProps {
	hero: Hero;
	setFolder: (value: string) => void;
}

/**
 * After the identity line in the editor header: the hero's folder, which opens a field to change it.
 */
export const EditFolderButton = (props: EditFolderProps) => {
	const heroes = useHeroes();
	const folders = Collections.distinct(heroes.map(h => h.folder).filter(f => !!f), f => f).sort();

	const content = (
		<div className='nu-edit-details'>
			<label className='nu-edit-details-label'>
				Folder
				<AutoComplete
					options={folders.map(f => ({ value: f, label: f }))}
					placeholder='None'
					allowClear={true}
					showSearch={{ filterOption: true }}
					value={props.hero.folder}
					onSelect={props.setFolder}
					onChange={props.setFolder}
				/>
			</label>
			<div className='nu-edit-details-helper'>Group this hero with others in the heroes list.</div>
		</div>
	);

	return (
		<Popover trigger='click' placement='bottomLeft' content={content}>
			<Button className='nu-edit-folder-button' type='text' size='small' icon={<FolderOutlined />} aria-label={props.hero.folder ? `Folder: ${props.hero.folder}. Change folder` : 'Add to a folder'}>
				{props.hero.folder || 'Add to folder'}
			</Button>
		</Popover>
	);
};
