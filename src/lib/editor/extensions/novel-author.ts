import { Node, mergeAttributes } from '@tiptap/core';

export const NovelAuthor = Node.create({
	name: 'novelAuthor',
	group: 'block',
	content: 'inline*',
	defining: true,
	isolating: true,
	allowGapCursor: false,

	parseHTML() {
		return [{ tag: 'p[data-type="novel-author"]' }];
	},

	renderHTML({ HTMLAttributes }) {
		return [
			'p',
			mergeAttributes(HTMLAttributes, {
				'data-type': 'novel-author',
				class: 'novel-meta__author'
			}),
			0
		];
	}
});
