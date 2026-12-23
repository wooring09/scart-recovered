import { Extension } from '@tiptap/core';
import { Plugin } from '@tiptap/pm/state';

export const EnsureNovelMeta = Extension.create({
	name: 'ensureNovelMeta',

	addProseMirrorPlugins() {
		return [
			new Plugin({
				appendTransaction: (transactions, _oldState, newState) => {
					if (transactions.some((tr) => tr.getMeta('composition'))) return null;
					if (!transactions.some((tr) => tr.docChanged)) return null;

					const { schema, doc } = newState;
					const titleType = schema.nodes.novelTitle;
					const authorType = schema.nodes.novelAuthor;
					if (!titleType || !authorType) return null;

					const hasTitle = doc.childCount > 0 && doc.child(0).type === titleType;
					const hasAuthor = hasTitle && doc.childCount > 1 && doc.child(1).type === authorType;
					if (hasTitle && hasAuthor) return null;

					const tr = newState.tr;
					if (!hasTitle) tr.insert(0, titleType.create());
					if (!hasAuthor) tr.insert(tr.doc.child(0).nodeSize, authorType.create());

					return tr;
				}
			})
		];
	}
});
