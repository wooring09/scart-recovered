import { Extension } from '@tiptap/core';
import type { DocumentTextStyle } from '../text-style-presets';

declare module '@tiptap/core' {
	interface Commands<ReturnType> {
		documentTextStyle: {
			applyDocumentTextStyle: (style: DocumentTextStyle) => ReturnType;
			clearDocumentTextStyle: () => ReturnType;
		};
	}
}

const TEXT_STYLE_KEYS = ['fontFamily', 'letterSpacing', 'lineHeight'] as const;

function hasTextStyleValue(attrs: Record<string, unknown>): boolean {
	return TEXT_STYLE_KEYS.some((key) => attrs[key]);
}

export const DocumentTextStyleExtension = Extension.create({
	name: 'documentTextStyle',

	addCommands() {
		return {
			applyDocumentTextStyle:
				(style) =>
				({ state, tr, dispatch }) => {
					const textStyle = state.schema.marks.textStyle;
					if (!textStyle) return false;

					const markPatch: Record<string, string | null> = {};
					if (style.fontFamily !== undefined) markPatch.fontFamily = style.fontFamily;
					if (style.letterSpacing !== undefined) markPatch.letterSpacing = style.letterSpacing;
					if (style.lineHeight !== undefined) markPatch.lineHeight = style.lineHeight;

					state.doc.descendants((node, pos) => {
						if (node.isText && node.text?.length) {
							const from = pos;
							const to = pos + node.nodeSize;
							const existing = textStyle.isInSet(node.marks)?.attrs ?? {};
							const next = { ...existing, ...markPatch };
							tr.removeMark(from, to, textStyle);
							if (hasTextStyleValue(next)) {
								tr.addMark(from, to, textStyle.create(next));
							}
						}

						if (
							style.textAlign &&
							(node.type.name === 'paragraph' || node.type.name === 'heading')
						) {
							tr.setNodeMarkup(pos, undefined, { ...node.attrs, textAlign: style.textAlign });
						}
					});

					if (dispatch) dispatch(tr);
					return true;
				},

			clearDocumentTextStyle:
				() =>
				({ state, tr, dispatch }) => {
					const textStyle = state.schema.marks.textStyle;
					if (!textStyle) return false;

					state.doc.descendants((node, pos) => {
						if (node.isText && node.text?.length) {
							const from = pos;
							const to = pos + node.nodeSize;
							const existing = textStyle.isInSet(node.marks)?.attrs ?? {};
							const next = { ...existing };
							for (const key of TEXT_STYLE_KEYS) delete next[key];
							tr.removeMark(from, to, textStyle);
							if (hasTextStyleValue(next)) {
								tr.addMark(from, to, textStyle.create(next));
							}
						}

						if (node.type.name === 'paragraph' || node.type.name === 'heading') {
							if (node.attrs.textAlign) {
								const { textAlign: _removed, ...rest } = node.attrs;
								tr.setNodeMarkup(pos, undefined, rest);
							}
						}
					});

					if (dispatch) dispatch(tr);
					return true;
				}
		};
	}
});
