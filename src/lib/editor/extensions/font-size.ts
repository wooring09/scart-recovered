import { Extension } from '@tiptap/core';

declare module '@tiptap/core' {
	interface Commands<ReturnType> {
		fontSize: {
			setFontSize: (fontSize: string) => ReturnType;
			unsetFontSize: () => ReturnType;
		};
	}
}

export const FONT_SIZE_PRESETS = [
	{ label: '작게', value: '0.875rem' },
	{ label: '보통', value: '1rem' },
	{ label: '크게', value: '1.25rem' },
	{ label: '더 크게', value: '1.75rem' },
	{ label: '가장 크게', value: '2.25rem' }
] as const;

export const FontSize = Extension.create({
	name: 'fontSize',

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
					fontSize: {
						default: null,
						parseHTML: (element) => element.style.fontSize || null,
						renderHTML: (attributes) => {
							if (!attributes.fontSize) return {};
							return { style: `font-size: ${attributes.fontSize}` };
						}
					}
				}
			}
		];
	},

	addCommands() {
		return {
			setFontSize:
				(fontSize) =>
				({ chain }) =>
					chain().setMark('textStyle', { fontSize }).run(),
			unsetFontSize:
				() =>
				({ chain }) =>
					chain().setMark('textStyle', { fontSize: null }).removeEmptyTextStyle().run()
		};
	}
});
