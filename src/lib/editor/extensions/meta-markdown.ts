import { Extension, InputRule, markInputRule, markPasteRule } from '@tiptap/core';
import type { MarkType } from '@tiptap/pm/model';
import type { EditorState } from '@tiptap/pm/state';

const BOLD_INPUT = /(?:^|\s)(\*\*(?!\s+\*\*)((?:[^*]+))\*\*(?!\s+\*\*))$/;
const BOLD_PASTE = /(?:^|\s)(\*\*(?!\s+\*\*)((?:[^*]+))\*\*(?!\s+\*\*))/g;
const ITALIC_STAR_INPUT = /(?:^|\s)(\*(?!\s+\*)((?:[^*]+))\*(?!\s+\*))$/;
const ITALIC_STAR_PASTE = /(?:^|\s)(\*(?!\s+\*)((?:[^*]+))\*(?!\s+\*))/g;
const ITALIC_UNDER_INPUT = /(?:^|\s)(_(?!\s+_)((?:[^_]+))_(?!\s+_))$/;
const ITALIC_UNDER_PASTE = /(?:^|\s)(_(?!\s+_)((?:[^_]+))_(?!\s+_))/g;
const STRIKE_INPUT = /(?:^|\s)(~~(?!\s+~~)((?:[^~]+))~~(?!\s+~~))$/;
const STRIKE_PASTE = /(?:^|\s)(~~(?!\s+~~)((?:[^~]+))~~(?!\s+~~))/g;
const CODE_INPUT = /(^|[^`])`([^`]+)`(?!`)$/;
const CODE_PASTE = /(^|[^`])`([^`]+)`(?!`)/g;

function isInMetaNode(state: EditorState, pos: number): boolean {
	const $pos = state.doc.resolve(pos);
	for (let depth = $pos.depth; depth > 0; depth -= 1) {
		const name = $pos.node(depth).type.name;
		if (name === 'novelTitle' || name === 'novelAuthor') return true;
	}
	return false;
}

function onlyInMetaInputRule(rule: InputRule): InputRule {
	return new InputRule({
		find: rule.find,
		undoable: rule.undoable,
		handler: (props) => {
			if (!isInMetaNode(props.state, props.range.from)) return null;
			return rule.handler(props);
		}
	});
}

function onlyInMetaPasteRule(rule: ReturnType<typeof markPasteRule>) {
	const originalHandler = rule.handler;
	return {
		...rule,
		handler: (props: Parameters<NonNullable<typeof originalHandler>>[0]) => {
			if (!isInMetaNode(props.state, props.range.from)) return null;
			return originalHandler?.(props) ?? null;
		}
	};
}

function metaInputRule(find: RegExp, type: MarkType): InputRule {
	return onlyInMetaInputRule(markInputRule({ find, type }));
}

function metaPasteRule(find: RegExp, type: MarkType) {
	return onlyInMetaPasteRule(markPasteRule({ find, type }));
}

/** Markdown input/paste for title & author fields (StarterKit rules skip custom meta blocks). */
export const NovelMetaMarkdown = Extension.create({
	name: 'novelMetaMarkdown',
	priority: 1000,

	addInputRules() {
		const { bold, italic, strike, code } = this.editor.schema.marks;
		const rules: InputRule[] = [];
		if (bold) rules.push(metaInputRule(BOLD_INPUT, bold));
		if (italic) {
			rules.push(metaInputRule(ITALIC_STAR_INPUT, italic));
			rules.push(metaInputRule(ITALIC_UNDER_INPUT, italic));
		}
		if (strike) rules.push(metaInputRule(STRIKE_INPUT, strike));
		if (code) rules.push(metaInputRule(CODE_INPUT, code));
		return rules;
	},

	addPasteRules() {
		const { bold, italic, strike, code } = this.editor.schema.marks;
		const rules = [];
		if (bold) rules.push(metaPasteRule(BOLD_PASTE, bold));
		if (italic) {
			rules.push(metaPasteRule(ITALIC_STAR_PASTE, italic));
			rules.push(metaPasteRule(ITALIC_UNDER_PASTE, italic));
		}
		if (strike) rules.push(metaPasteRule(STRIKE_PASTE, strike));
		if (code) rules.push(metaPasteRule(CODE_PASTE, code));
		return rules;
	}
});
