import type { JSONContent } from '@tiptap/core';
import { DEFAULT_DOCUMENT_SCENE_LAYOUT } from './document-scene-layout';
import { DEFAULT_BODY_BG, DEFAULT_PAGE_BG, DEFAULT_SCENE_BGM } from './types';
import { createNovelAuthorNode, createNovelTitleNode } from './meta-content';

export function createDefaultDocument(title = '새 소설'): JSONContent {
	return {
		type: 'doc',
		attrs: {
			sceneLayout: { ...DEFAULT_DOCUMENT_SCENE_LAYOUT }
		},
		content: [
			createNovelTitleNode(title),
			createNovelAuthorNode(''),
			{
				type: 'scene',
				attrs: {
					themeId: null,
					pageBg: { ...DEFAULT_PAGE_BG },
					bodyBg: { ...DEFAULT_BODY_BG },
					sceneBgm: { ...DEFAULT_SCENE_BGM }
				},
				content: [
					{
						type: 'paragraph',
						content: [{ type: 'text', text: '첫 소설이 생성됐어요. 여기서 이야기를 시작해 보세요.' }]
					}
				]
			}
		]
	};
}

export function parseContentJson(raw: unknown): JSONContent {
	if (!raw) return createDefaultDocument();
	if (typeof raw === 'string') {
		try {
			const parsed = JSON.parse(raw) as JSONContent;
			return parsed?.type === 'doc' ? parsed : createDefaultDocument();
		} catch {
			return createDefaultDocument();
		}
	}
	if (typeof raw === 'object' && raw !== null && (raw as JSONContent).type === 'doc') {
		return raw as JSONContent;
	}
	return createDefaultDocument();
}
