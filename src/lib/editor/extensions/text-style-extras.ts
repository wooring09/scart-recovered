import { Extension } from '@tiptap/core';

declare module '@tiptap/core' {
	interface Commands<ReturnType> {
		inlineTextStyle: {
			setInlineFontFamily: (fontFamily: string | null) => ReturnType;
			unsetInlineFontFamily: () => ReturnType;
			setInlineLetterSpacing: (letterSpacing: string | null) => ReturnType;
			unsetInlineLetterSpacing: () => ReturnType;
			setInlineLineHeight: (lineHeight: string | null) => ReturnType;
			unsetInlineLineHeight: () => ReturnType;
		};
	}
}

function styleAttr(name: string, value: unknown) {
	if (!value) return {};
	return { style: `${name}: ${value}` };
}

export const TextStyleExtras = Extension.create({
	name: 'textStyleExtras',

	addOptions() {
		return {
			types: ['textStyle']
		};
	},

	addGlobalAttributes() {
		return [
			{
				types: this.options.types,
				attributes: {
					fontFamily: {
						default: null,
						parseHTML: (element) => element.style.fontFamily?.replaceAll('"', "'") || null,
						renderHTML: (attributes) => styleAttr('font-family', attributes.fontFamily)
					},
					letterSpacing: {
						default: null,
						parseHTML: (element) => element.style.letterSpacing || null,
						renderHTML: (attributes) => styleAttr('letter-spacing', attributes.letterSpacing)
					},
					lineHeight: {
						default: null,
						parseHTML: (element) => element.style.lineHeight || null,
						renderHTML: (attributes) => styleAttr('line-height', attributes.lineHeight)
					}
				}
			}
		];
	},

	addCommands() {
		return {
			setInlineFontFamily:
				(fontFamily) =>
				({ chain }) =>
					fontFamily
						? chain().setMark('textStyle', { fontFamily }).run()
						: chain().setMark('textStyle', { fontFamily: null }).removeEmptyTextStyle().run(),
			unsetInlineFontFamily:
				() =>
				({ chain }) =>
					chain().setMark('textStyle', { fontFamily: null }).removeEmptyTextStyle().run(),
			setInlineLetterSpacing:
				(letterSpacing) =>
				({ chain }) =>
					letterSpacing
						? chain().setMark('textStyle', { letterSpacing }).run()
						: chain().setMark('textStyle', { letterSpacing: null }).removeEmptyTextStyle().run(),
			unsetInlineLetterSpacing:
				() =>
				({ chain }) =>
					chain().setMark('textStyle', { letterSpacing: null }).removeEmptyTextStyle().run(),
			setInlineLineHeight:
				(lineHeight) =>
				({ chain }) =>
					lineHeight
						? chain().setMark('textStyle', { lineHeight }).run()
						: chain().setMark('textStyle', { lineHeight: null }).removeEmptyTextStyle().run(),
			unsetInlineLineHeight:
				() =>
				({ chain }) =>
					chain().setMark('textStyle', { lineHeight: null }).removeEmptyTextStyle().run()
		};
	}
});
