import { SourcebookElementKind } from '@/models/sourcebook';

export interface LibraryCategory {
	kind: SourcebookElementKind;
	label: string;
}

export interface LibraryCategories {
	player: LibraryCategory[];
	director: LibraryCategory[];
	homebrew: LibraryCategory[];
}

export class LibraryCategoryLogic {
	// "Ancestries" → "Ancestry", "Classes" → "Class", "Monster Groups" → "Monster Group", "Terrain" → "Terrain"
	static getSingularLabel(label: string): string {
		if (label.endsWith('ies')) {
			return `${label.slice(0, -3)}y`;
		}
		if (label.endsWith('sses')) {
			return label.slice(0, -2);
		}
		if (label.endsWith('s')) {
			return label.slice(0, -1);
		}
		return label;
	}

	// The kinds shown in the Library's selector, grouped the same way on every layout.
	static getCategories(showMonsters: boolean): LibraryCategories {
		const player: LibraryCategory[] = [
			{ kind: 'ancestry', label: 'Ancestries' },
			{ kind: 'career', label: 'Careers' },
			{ kind: 'class', label: 'Classes' },
			{ kind: 'complication', label: 'Complications' },
			{ kind: 'culture', label: 'Cultures' },
			{ kind: 'domain', label: 'Domains' },
			{ kind: 'imbuement', label: 'Imbuements' },
			{ kind: 'item', label: 'Items' },
			{ kind: 'kit', label: 'Kits' },
			{ kind: 'perk', label: 'Perks' },
			{ kind: 'project', label: 'Projects' },
			{ kind: 'subclass', label: 'Subclasses' },
			{ kind: 'title', label: 'Titles' }
		];

		const director: LibraryCategory[] = [
			{ kind: 'adventure', label: 'Adventures' },
			{ kind: 'encounter', label: 'Encounters' },
			{ kind: 'monster-group', label: showMonsters ? 'Monsters' : 'Monster Groups' },
			{ kind: 'montage', label: 'Montages' },
			{ kind: 'negotiation', label: 'Negotiations' },
			{ kind: 'tactical-map', label: 'Tactical Maps' },
			{ kind: 'terrain', label: 'Terrain' }
		];

		// Extensions change elements from both lists, so they get a section of their own
		const homebrew: LibraryCategory[] = [
			{ kind: 'extension', label: 'Extensions' }
		];

		return { player, director, homebrew };
	}
}
