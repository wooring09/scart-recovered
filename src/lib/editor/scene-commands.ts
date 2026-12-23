import type { Node as ProseMirrorNode, ResolvedPos } from '@tiptap/pm/model';
import { Fragment } from '@tiptap/pm/model';
import type { EditorState, Transaction } from '@tiptap/pm/state';
import { TextSelection } from '@tiptap/pm/state';
import { DEFAULT_BODY_BG, DEFAULT_PAGE_BG, DEFAULT_SCENE_BGM, type SceneAttrs } from './types';

export function findSceneDepth($pos: ResolvedPos): number {
	for (let depth = $pos.depth; depth > 0; depth -= 1) {
		if ($pos.node(depth).type.name === 'scene') return depth;
	}
	return -1;
}

export function getSceneIndex($pos: ResolvedPos): number {
	const depth = findSceneDepth($pos);
	if (depth < 0) return -1;
	const doc = $pos.node(depth - 1);
	const docIndex = $pos.index(depth - 1);
	let sceneIndex = 0;
	for (let i = 0; i < docIndex; i += 1) {
		if (doc.child(i).type.name === 'scene') sceneIndex += 1;
	}
	return sceneIndex;
}

function findPreviousSceneDocIndex(doc: ProseMirrorNode, beforeIndex: number): number {
	for (let i = beforeIndex - 1; i >= 0; i -= 1) {
		if (doc.child(i).type.name === 'scene') return i;
	}
	return -1;
}

export function isAtSceneStart($pos: ResolvedPos): boolean {
	const sceneDepth = findSceneDepth($pos);
	if (sceneDepth < 0) return false;
	if ($pos.index(sceneDepth) !== 0) return false;
	return $pos.parentOffset === 0;
}

export function scenePosBefore(doc: ProseMirrorNode, sceneIndex: number): number {
	let pos = 0;
	for (let i = 0; i < sceneIndex; i += 1) {
		pos += doc.child(i).nodeSize;
	}
	return pos;
}

function copySceneAttrs(attrs: Record<string, unknown>): SceneAttrs {
	return {
		themeId: (attrs.themeId as string | null) ?? null,
		pageBg: (attrs.pageBg as SceneAttrs['pageBg']) ?? { ...DEFAULT_PAGE_BG },
		bodyBg: (attrs.bodyBg as SceneAttrs['bodyBg']) ?? { ...DEFAULT_BODY_BG },
		sceneBgm: (attrs.sceneBgm as SceneAttrs['sceneBgm']) ?? { ...DEFAULT_SCENE_BGM },
		sceneLayout: (attrs.sceneLayout as SceneAttrs['sceneLayout']) ?? null
	};
}

function ensureBlocks(fragment: Fragment, paragraph: ProseMirrorNode['type']): Fragment {
	if (fragment.size > 0) return fragment;
	return Fragment.from(paragraph.create());
}

function setCursorAt(tr: Transaction, pos: number) {
	const safe = Math.max(1, Math.min(pos, tr.doc.content.size - 1));
	tr.setSelection(TextSelection.near(tr.doc.resolve(safe)));
}

export function splitSceneAtSelection(state: EditorState, tr: Transaction): boolean {
	return splitSceneAtPos(state, tr, state.selection.$from.pos);
}

/** Split the scene that contains `pos` at that document position. */
export function splitSceneAtPos(state: EditorState, tr: Transaction, pos: number): boolean {
	const $pos = state.doc.resolve(pos);
	const sceneDepth = findSceneDepth($pos);
	if (sceneDepth < 0) return false;

	const scene = $pos.node(sceneDepth);
	const sceneType = scene.type;
	const sceneIndex = $pos.index(sceneDepth - 1);
	const scenePos = scenePosBefore(state.doc, sceneIndex);
	const sceneStart = scenePos + 1;
	const sceneEnd = scenePos + scene.nodeSize - 1;
	const attrs = copySceneAttrs(scene.attrs);
	const paragraph = state.schema.nodes.paragraph;

	if (pos <= sceneStart) {
		const emptyScene = sceneType.create(attrs, ensureBlocks(Fragment.empty, paragraph));
		tr.insert(scenePos, emptyScene);
		setCursorAt(tr, scenePos + 2);
		return true;
	}

	if (pos >= sceneEnd) {
		const newScene = sceneType.create(attrs, ensureBlocks(Fragment.empty, paragraph));
		tr.insert(scenePos + scene.nodeSize, newScene);
		setCursorAt(tr, scenePos + scene.nodeSize + 2);
		return true;
	}

	const before = ensureBlocks(state.doc.slice(sceneStart, pos).content, paragraph);
	const after = ensureBlocks(state.doc.slice(pos, sceneEnd).content, paragraph);
	const firstScene = sceneType.create(attrs, before);
	const secondScene = sceneType.create(attrs, after);

	tr.replaceWith(scenePos, scenePos + scene.nodeSize, [firstScene, secondScene]);
	setCursorAt(tr, scenePos + firstScene.nodeSize + 1);
	return true;
}

export function mergeSceneWithPrevious(state: EditorState, tr: Transaction): boolean {
	const { $from } = state.selection;
	const sceneDepth = findSceneDepth($from);
	if (sceneDepth < 0) return false;

	if (getSceneIndex($from) <= 0) return false;

	const scene = $from.node(sceneDepth);
	const docChildIndex = $from.index(sceneDepth - 1);
	const prevSceneDocIndex = findPreviousSceneDocIndex(state.doc, docChildIndex);
	if (prevSceneDocIndex < 0) return false;

	const scenePos = scenePosBefore(state.doc, docChildIndex);
	const prevScene = state.doc.child(prevSceneDocIndex);
	const prevScenePos = scenePosBefore(state.doc, prevSceneDocIndex);

	const joinAt = prevScenePos + prevScene.content.size + 1;
	const merged = prevScene.type.create(prevScene.attrs, prevScene.content.append(scene.content));

	tr.replaceWith(prevScenePos, scenePos + scene.nodeSize, merged);
	setCursorAt(tr, joinAt);
	return true;
}
