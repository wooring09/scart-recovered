import { Extension } from '@tiptap/core';
import type { Mark } from '@tiptap/pm/model';
import { Plugin, PluginKey } from '@tiptap/pm/state';

const IME_PLUGIN_KEY = new PluginKey('scartKoreanImeFix');

/**
 * Chrome/Windows + ProseMirror: compositionstart with storedMarks runs a
 * markCursor/endComposition path that breaks Korean IME (jamo get committed separately).
 * Stash marks for the session, restore them after compositionend, and apply to inserted text.
 */
export const KoreanImeFix = Extension.create({
	name: 'koreanImeFix',
	priority: 10000,

	addProseMirrorPlugins() {
		let composeFrom: number | null = null;
		let stashedMarks: readonly Mark[] | null = null;

		return [
			new Plugin({
				key: IME_PLUGIN_KEY,
				props: {
					handleDOMEvents: {
						compositionstart(view) {
							composeFrom = view.state.selection.from;
							const stored = view.state.storedMarks;
							if (!stored?.length) return false;

							stashedMarks = stored;
							let tr = view.state.tr.setMeta('addToHistory', false);
							for (const mark of stored) {
								tr = tr.removeStoredMark(mark.type);
							}
							view.dispatch(tr);
							return false;
						},
						compositionend(view) {
							const marks = stashedMarks;
							const from = composeFrom;
							composeFrom = null;
							stashedMarks = null;

							if (!marks?.length) return false;

							const to = view.state.selection.from;
							let tr = view.state.tr.setMeta('addToHistory', false);
							if (from != null && to > from) {
								for (const mark of marks) {
									tr = tr.addMark(from, to, mark);
								}
							}
							tr = tr.setStoredMarks(marks);
							view.dispatch(tr);
							return false;
						}
					}
				}
			})
		];
	}
});

export function isEditorComposing(editor: { view: { composing: boolean } } | null): boolean {
	return Boolean(editor?.view.composing);
}
