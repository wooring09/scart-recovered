import type { Editor } from '@tiptap/core';
import { DEFAULT_BODY_BG, DEFAULT_PAGE_BG, DEFAULT_SCENE_BGM, type PageBackground, type SceneAttrs } from './types';
import { normalizeSceneBgm } from './scene-bgm';

function normalizePageBg(raw: unknown): PageBackground {
	if (typeof raw === 'string') {
		try {
			return JSON.parse(raw) as PageBackground;
		} catch {
			return { ...DEFAULT_PAGE_BG };
		}
	}
	if (raw && typeof raw === 'object') {
		return { ...(raw as PageBackground) };
	}
	return { ...DEFAULT_PAGE_BG };
}

export function getActiveSceneAttrs(editor: Editor | null): SceneAttrs | null {
	if (!editor) return null;
	const { $from } = editor.state.selection;
	for (let depth = $from.depth; depth > 0; depth -= 1) {
		const node = $from.node(depth);
		if (node.type.name === 'scene') {
			return {
				themeId: node.attrs.themeId ?? null,
				pageBg: normalizePageBg(node.attrs.pageBg),
				bodyBg: node.attrs.bodyBg ?? { ...DEFAULT_BODY_BG },
				sceneBgm: normalizeSceneBgm(node.attrs.sceneBgm),
				sceneLayout: node.attrs.sceneLayout ?? null
			};
		}
	}
	return null;
}

export function collectThemeIds(doc: { content?: Array<{ type?: string; attrs?: { themeId?: string | null } }> }): string[] {
	return (doc.content ?? [])
		.filter((n) => n.type === 'scene' && n.attrs?.themeId)
		.map((n) => n.attrs!.themeId as string);
}
