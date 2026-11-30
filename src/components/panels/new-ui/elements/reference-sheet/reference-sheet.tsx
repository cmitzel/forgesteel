import { ReactNode, useState } from 'react';
import { ConditionIcon } from '@/components/controls/new-ui/condition-icon/condition-icon';
import { ConditionLogic } from '@/logic/condition-logic';
import { Hero } from '@/models/hero';
import { HeroAbilityCard } from '@/components/panels/new-ui/elements/ability-card/ability-card';
import { HeroLogic } from '@/logic/hero-logic';
import { Input } from 'antd';
import { Markdown } from '@/components/controls/markdown/markdown';
import { ReferenceLogic } from '@/logic/reference-logic';
import { RollMark } from '@/components/controls/new-ui/roll-mark/roll-mark';
import { RulesPage } from '@/enums/rules-page';
import { SearchOutlined } from '@ant-design/icons';
import { Sheet } from '@/components/controls/new-ui/sheet/sheet';
import { SheetGrid } from '@/components/controls/new-ui/sheet-card/sheet-card';
import { Sourcebook } from '@/models/sourcebook';
import { SourcebookLogic } from '@/logic/sourcebook-logic';

import './reference-sheet.scss';

interface Props {
	open: boolean;
	// With a hero, its skills and languages are marked and its numbers worked into the standard abilities
	hero: Hero | null;
	sourcebooks: Sourcebook[];
	// The tab it opens on
	page?: RulesPage;
	onClose: () => void;
}

const PAGES = [ RulesPage.Rules, RulesPage.Conditions, RulesPage.Skills, RulesPage.Languages, RulesPage.Abilities ];

// A name with what it says, and the hero's mark when it's theirs
const Entry = (props: { name: ReactNode, on?: boolean, children: ReactNode }) => (
	<div className={props.on ? 'nu-ref-entry nu-ref-entry--on' : 'nu-ref-entry'}>
		<div className='nu-ref-entry-name'>{props.on ? <span className='nu-ref-mark' aria-label='Yours'>◆</span> : null}{props.name}</div>
		<div className='nu-ref-entry-text'>{props.children}</div>
	</div>
);

/**
 * The rules reference (docs/new-ui/DESIGN.md → Sheet: the dialog variant): rules topics with search, conditions,
 * skills and languages (the hero's marked), and the standard abilities. Opened from the sidebar, and from a hero
 * sheet's rules links on the right tab. Its lists are `ReferenceLogic`'s, shared with the classic reference.
 */
export const ReferenceSheet = (props: Props) => {
	const [ page, setPage ] = useState<RulesPage>(props.page ?? RulesPage.Rules);
	const [ openedFor, setOpenedFor ] = useState<RulesPage | undefined>(props.page);
	const [ search, setSearch ] = useState<string>('');
	const [ topic, setTopic ] = useState<string | null>(null);

	// Opened again on another tab: show that one
	if (props.page !== openedFor) {
		setOpenedFor(props.page);
		if (props.page) {
			setPage(props.page);
		}
	}

	const hero = props.hero;
	const sourcebooks = hero ? props.sourcebooks.filter(sb => hero.sourcebookIDs.includes(sb.id)) : props.sourcebooks;

	const getRules = () => {
		const rules = ReferenceLogic.getRules(search);
		return (
			<>
				<Input className='nu-ref-search' placeholder='Search the rules' allowClear={true} prefix={<SearchOutlined />} value={search} onChange={e => setSearch(e.target.value)} />
				<div className='nu-ref-topics'>
					{
						rules.map(r => {
							const open = topic === r.label;
							return (
								<div key={r.label} className='nu-ref-topic'>
									<button type='button' className='nu-ref-topic-head' aria-expanded={open} onClick={() => setTopic(open ? null : r.label)}>
										<span>{r.label}</span>
										<span className='nu-ref-topic-chevron' aria-hidden='true'>{open ? '−' : '+'}</span>
									</button>
									{open ? <Markdown className='nu-ref-topic-body' text={r.content} /> : null}
								</div>
							);
						})
					}
					{rules.length === 0 ? <div className='nu-ref-none'>No topics match.</div> : null}
				</div>
			</>
		);
	};

	const getConditions = () => (
		<div className='nu-ref-list'>
			{
				ReferenceLogic.conditions.map(c => (
					<Entry key={c} name={<><ConditionIcon type={c} size={18} />{c}</>}>
						<Markdown text={ConditionLogic.getDescription(c)} />
					</Entry>
				))
			}
		</div>
	);

	const getSkills = () => {
		const all = SourcebookLogic.getSkills(sourcebooks);
		const mine = hero ? HeroLogic.getSkills(hero, sourcebooks).map(s => s.name) : [];
		const modifiersFor = ReferenceLogic.getSkillModifiers(hero);
		return ReferenceLogic.skillLists.map(list => (
			<div key={list} className='nu-ref-group'>
				<h3 className='nu-ref-heading'>{list}</h3>
				<div className='nu-ref-list'>
					{
						all.filter(s => s.list === list).map(s => {
							const modifiers = modifiersFor(s);
							return (
								<Entry key={s.name} on={mine.includes(s.name)} name={<>{s.name}{modifiers.length > 0 ? <RollMark modifier={modifiers[0].data.modifier} multiple={modifiers.length > 1} /> : null}</>}>
									{s.description}
								</Entry>
							);
						})
					}
				</div>
			</div>
		));
	};

	const getLanguages = () => {
		const all = SourcebookLogic.getLanguages(sourcebooks);
		const mine = hero ? HeroLogic.getLanguages(hero, sourcebooks).map(l => l.name) : [];
		return ReferenceLogic.languageTypes.map(type => (
			<div key={type} className='nu-ref-group'>
				<h3 className='nu-ref-heading'>{type} languages</h3>
				<div className='nu-ref-list'>
					{
						all.filter(l => l.type === type).map(l => (
							<Entry key={l.name} on={mine.includes(l.name)} name={l.name}>
								{l.description}
								{l.related.length > 0 ? <div className='nu-ref-related'>Related to {l.related.join(', ')}</div> : null}
							</Entry>
						))
					}
				</div>
			</div>
		));
	};

	const getAbilities = () => ReferenceLogic.getStandardAbilities().map(group => (
		<div key={group.key} className='nu-ref-group'>
			<h3 className='nu-ref-heading'>{group.label}</h3>
			<SheetGrid minWidth={300}>
				{group.abilities.map(a => <HeroAbilityCard key={a.id} ability={hero ? HeroLogic.applyAbilityCustomization(hero, a) : a} hero={hero ?? undefined} />)}
			</SheetGrid>
		</div>
	));

	const getContent = () => {
		switch (page) {
			case RulesPage.Rules:
				return getRules();
			case RulesPage.Conditions:
				return getConditions();
			case RulesPage.Skills:
				return getSkills();
			case RulesPage.Languages:
				return getLanguages();
			case RulesPage.Abilities:
				return getAbilities();
		}
	};

	const tabs = (
		<div className='nu-ref-tabs' role='tablist' aria-label='Reference'>
			{
				PAGES.map(p => (
					<button key={p} type='button' role='tab' aria-selected={p === page} className={p === page ? 'nu-ref-tab nu-ref-tab--on' : 'nu-ref-tab'} onClick={() => setPage(p)}>
						{p}
					</button>
				))
			}
		</div>
	);

	return (
		<Sheet open={props.open} onClose={props.onClose} variant='dialog' head={tabs}>
			<div className='nu-ref'>
				{props.open ? getContent() : null}
			</div>
		</Sheet>
	);
};
