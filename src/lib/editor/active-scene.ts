import type { Editor } from '@tiptap/core';
import type { Node as ProseMirrorNode } from '@tiptap/pm/model';
import {
	DEFAULT_BODY_BG,
	type BodyBackground,
	type PageBackground,
	type SceneAttrs,
	type SceneBgm
} from './types';
import { cloneSceneBgm, normalizeSceneBgm } from './scene-bgm';
import { normalizeDocumentSceneLayout, type DocumentSceneLayout } from './document-scene-layout';
import { getSceneIndex, scenePosBefore } from './scene-commands';

function normalizePageBg(raw: unknown): PageBackground {
	if (typeof raw === 'string') {
		try {
			return JSON.parse(raw) as PageBackground;
		} catch {
			return { type: 'color', color: '#f8f6f2', imageId: null, filter: 'none' };
		}
	}
	if (raw && typeof raw === 'object') {
		return { ...(raw as PageBackground) };
	}
	return { type: 'color', color: '#f8f6f2', imageId: null, filter: 'none' };
}

function clonePageBg(pageBg: PageBackground): PageBackground {
	return { ...pageBg };
}

function cloneBodyBg(bodyBg: BodyBackground): BodyBackground {
	return { ...bodyBg };
}

function sceneAttrsFromNode(attrs: Record<string, unknown>): SceneAttrs {
	return {
		themeId: (attrs.themeId as string | null) ?? null,
		pageBg: normalizePageBg(attrs.pageBg),
		bodyBg: (attrs.bodyBg as BodyBackground) ?? { ...DEFAULT_BODY_BG },
		sceneBgm: normalizeSceneBgm(attrs.sceneBgm),
		sceneLayout: attrs.sceneLayout
			? normalizeDocumentSceneLayout(attrs.sceneLayout)
			: null
	};
}

export function getActiveSceneIndex(editor: Editor | null): number | null {
	if (!editor) return null;
	const idx = getSceneIndex(editor.state.selection.$from);
	return idx < 0 ? null : idx;
}

export function getSceneCount(editor: Editor | null): number {
	if (!editor) return 0;
	let count = 0;
	editor.state.doc.forEach((child) => {
		if (child.type.name === 'scene') count += 1;
	});
	return count;
}

export function getSceneAttrsByIndex(editor: Editor | null, sceneIndex: number | null): SceneAttrs | null {
	if (!editor || sceneIndex == null || sceneIndex < 0) return null;
	let seen = 0;
	let found: SceneAttrs | null = null;
	editor.state.doc.forEach((child) => {
		if (child.type.name !== 'scene') return;
		if (seen === sceneIndex) found = sceneAttrsFromNode(child.attrs as Record<string, unknown>);
		seen += 1;
	});
	return found;
}

export function getActiveSceneAttrs(editor: Editor | null): SceneAttrs | null {
	if (!editor) return null;
	const { $from } = editor.state.selection;
	for (let depth = $from.depth; depth > 0; depth -= 1) {
		const node = $from.node(depth);
		if (node.type.name === 'scene') {
			return sceneAttrsFromNode(node.attrs as Record<string, unknown>);
		}
	}
	return null;
}

function docChildIndexForScene(doc: ProseMirrorNode, sceneIndex: number): number {
	let seen = 0;
	for (let i = 0; i < doc.childCount; i += 1) {
		if (doc.child(i).type.name !== 'scene') continue;
		if (seen === sceneIndex) return i;
		seen += 1;
	}
	return -1;
}

export function applySceneAttrsByIndex(
	editor: Editor,
	sceneIndex: number,
	patch: Partial<{
		themeId: string | null;
		pageBg: PageBackground;
		bodyBg: BodyBackground;
		sceneBgm: SceneBgm;
		sceneLayout: DocumentSceneLayout | null;
	}>,
	skipHistory = false
): boolean {
	const { state } = editor;
	const docIndex = docChildIndexForScene(state.doc, sceneIndex);
	if (docIndex < 0) return false;

	const targetPos = scenePosBefore(state.doc, docIndex);
	const targetNode = state.doc.child(docIndex);
	const current = sceneAttrsFromNode(targetNode.attrs as Record<string, unknown>);
	const nextAttrs: Record<string, unknown> = {
		themeId: patch.themeId !== undefined ? patch.themeId : current.themeId,
		pageBg: patch.pageBg ? clonePageBg({ ...current.pageBg, ...patch.pageBg }) : current.pageBg,
		bodyBg: patch.bodyBg ? cloneBodyBg({ ...current.bodyBg, ...patch.bodyBg }) : current.bodyBg,
		sceneBgm:
			patch.sceneBgm !== undefined
				? cloneSceneBgm({ ...current.sceneBgm, ...patch.sceneBgm })
				: current.sceneBgm,
		sceneLayout:
			patch.sceneLayout !== undefined
				? patch.sceneLayout
					? normalizeDocumentSceneLayout(patch.sceneLayout)
					: null
				: current.sceneLayout ?? null
	};

	let tr = state.tr.setNodeMarkup(targetPos, undefined, nextAttrs);
	if (skipHistory) tr = tr.setMeta('addToHistory', false);
	editor.view.dispatch(tr);
	return true;
}

/** Place the caret inside a scene so sidebar/selection tools target it. */
export function focusSceneByIndex(editor: Editor, sceneIndex: number): boolean {
	const docIndex = docChildIndexForScene(editor.state.doc, sceneIndex);
	if (docIndex < 0) return false;
	const pos = scenePosBefore(editor.state.doc, docIndex);
	return editor.chain().setTextSelection(pos + 2).run();
}

export function collectThemeIds(doc: {
	content?: Array<{ type?: string; attrs?: { themeId?: string | null } }>;
}): string[] {
	return (doc.content ?? [])
		.filter((n) => n.type === 'scene' && n.attrs?.themeId)
		.map((n) => n.attrs!.themeId as string);
}
