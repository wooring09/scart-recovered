import { Node, mergeAttributes } from '@tiptap/core';

export const NovelTitle = Node.create({
	name: 'novelTitle',
	group: 'block',
	content: 'inline*',
	defining: true,
	isolating: true,
	allowGapCursor: false,

	parseHTML() {
		return [{ tag: 'h1[data-type="novel-title"]' }];
	},

	renderHTML({ HTMLAttributes }) {
		return [
			'h1',
			mergeAttributes(HTMLAttributes, {
				'data-type': 'novel-title',
				class: 'novel-meta__title'
			}),
			0
		];
	}
});
