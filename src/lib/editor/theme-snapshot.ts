import type { Editor } from '@tiptap/core';
import type { Node as PMNode } from '@tiptap/pm/model';
import type { EditorView } from '@tiptap/pm/view';
import {
	normalizeDocumentSceneLayout,
	sceneLayoutFromDoc,
	type DocumentSceneLayout
} from './document-scene-layout';
import type { EditorThemeDTO } from '$lib/server/model/theme';
import { resolveImageSrc } from './default-images';
import type { TextAlign } from './text-style-presets';
import {
	DEFAULT_BODY_BG,
	DEFAULT_PAGE_BG,
	DEFAULT_SCENE_BGM,
	type BodyBackground,
	type PageBackground,
	type SceneAttrs,
	type SceneBgm,
	type ThemeStyles,
	type ThemeTextStyle
} from './types';

function cloneJson<T>(value: T): T {
	return JSON.parse(JSON.stringify(value)) as T;
}

export function extractFirstTextStyleFromScene(sceneNode: PMNode): ThemeTextStyle {
	const result: ThemeTextStyle = {};
	let done = false;

	sceneNode.descendants((node) => {
		if (done) return false;
		if (node.type.name !== 'paragraph' && node.type.name !== 'heading') return;
		if (!node.textContent.trim()) return;

		const align = node.attrs.textAlign;
		if (align === 'left' || align === 'center' || align === 'right') {
			result.textAlign = align as TextAlign;
		}

		node.forEach((child) => {
			if (!child.isText) return;
			const mark = child.marks.find((m) => m.type.name === 'textStyle');
			if (!mark) return;
			if (mark.attrs.fontFamily) result.fontFamily = mark.attrs.fontFamily as string;
			if (mark.attrs.letterSpacing) result.letterSpacing = mark.attrs.letterSpacing as string;
			if (mark.attrs.lineHeight) result.lineHeight = mark.attrs.lineHeight as string;
			if (mark.attrs.fontSize) result.fontSize = mark.attrs.fontSize as string;
			if (mark.attrs.color) result.color = mark.attrs.color as string;
		});

		done = true;
		return false;
	});

	return result;
}

function readSceneLayoutFromAttrs(attrs: Record<string, unknown>): DocumentSceneLayout | null {
	if (!attrs.sceneLayout) return null;
	return normalizeDocumentSceneLayout(attrs.sceneLayout);
}

export function captureSceneThemeSnapshot(
	editor: Editor,
	themeMap: Map<string, ThemeStyles>,
	scenePos?: number
): { name: string; styles: ThemeStyles } | null {
	const { state } = editor;
	let sceneNode: PMNode | null = null;
	let resolvedScenePos = scenePos ?? null;

	if (resolvedScenePos != null) {
		sceneNode = state.doc.nodeAt(resolvedScenePos);
		if (sceneNode?.type.name !== 'scene') {
			sceneNode = null;
			try {
				const safe = Math.min(Math.max(resolvedScenePos + 1, 1), state.doc.content.size);
				const $pos = state.doc.resolve(safe);
				for (let depth = $pos.depth; depth > 0; depth -= 1) {
					if ($pos.node(depth).type.name === 'scene') {
						sceneNode = $pos.node(depth);
						resolvedScenePos = $pos.before(depth);
						break;
					}
				}
			} catch {
				sceneNode = null;
			}
		}
	}

	if (!sceneNode) {
		const { $from } = state.selection;
		for (let depth = $from.depth; depth > 0; depth -= 1) {
			const node = $from.node(depth);
			if (node.type.name === 'scene') {
				sceneNode = node;
				resolvedScenePos = $from.before(depth);
				break;
			}
		}
	}

	if (!sceneNode || resolvedScenePos == null) return null;

	const attrs = sceneNode.attrs as Record<string, unknown>;
	const pageBg = cloneJson(normalizePageBg(attrs.pageBg));
	const bodyBg = cloneJson(normalizeBodyBg(attrs.bodyBg));
	const sceneBgm = cloneJson(normalizeSceneBgm(attrs.sceneBgm));
	const sceneLayout = readSceneLayoutFromAttrs(attrs) ?? sceneLayoutFromDoc(editor.getJSON());
	const textStyle = extractFirstTextStyleFromScene(sceneNode);

	const linked = attrs.themeId ? themeMap.get(attrs.themeId as string) : undefined;
	const styles: ThemeStyles = {
		fontFamily: textStyle.fontFamily ?? linked?.fontFamily ?? 'Pretendard, sans-serif',
		textColor: textStyle.color ?? linked?.textColor ?? '#1f2937',
		paragraphSpacing: linked?.paragraphSpacing ?? '0.65rem',
		pageBg,
		bodyBg,
		sceneBgm,
		sceneLayout: cloneJson(sceneLayout),
		textStyle: cloneJson(textStyle)
	};

	const sceneIndex = countScenesBefore(state.doc, resolvedScenePos) + 1;
	return { name: `구간 ${sceneIndex}`, styles };
}

function countScenesBefore(doc: PMNode, pos: number): number {
	let count = 0;
	doc.nodesBetween(0, pos, (node) => {
		if (node.type.name === 'scene') count += 1;
	});
	return count;
}

function normalizePageBg(raw: unknown): PageBackground {
	if (raw && typeof raw === 'object') return { ...DEFAULT_PAGE_BG, ...(raw as PageBackground) };
	return { ...DEFAULT_PAGE_BG };
}

function normalizeBodyBg(raw: unknown): BodyBackground {
	if (raw && typeof raw === 'object') return { ...DEFAULT_BODY_BG, ...(raw as BodyBackground) };
	return { ...DEFAULT_BODY_BG };
}

function normalizeSceneBgm(raw: unknown): SceneBgm {
	if (raw && typeof raw === 'object') return { ...DEFAULT_SCENE_BGM, ...(raw as SceneBgm) };
	return { ...DEFAULT_SCENE_BGM };
}

export function applyTextStyleToScene(tr: import('@tiptap/pm/state').Transaction, scenePos: number, sceneNode: PMNode, style: ThemeTextStyle) {
	const textStyle = tr.doc.type.schema.marks.textStyle;
	if (!textStyle) return;

	const markPatch: Record<string, string | null> = {};
	if (style.fontFamily !== undefined) markPatch.fontFamily = style.fontFamily;
	if (style.letterSpacing !== undefined) markPatch.letterSpacing = style.letterSpacing;
	if (style.lineHeight !== undefined) markPatch.lineHeight = style.lineHeight;
	if (style.fontSize !== undefined) markPatch.fontSize = style.fontSize;
	if (style.color !== undefined) markPatch.color = style.color;

	const sceneEnd = scenePos + sceneNode.nodeSize;

	tr.doc.nodesBetween(scenePos + 1, sceneEnd - 1, (node, pos) => {
		if (node.isText && node.text?.length) {
			const from = pos;
			const to = pos + node.nodeSize;
			const existing = textStyle.isInSet(node.marks)?.attrs ?? {};
			const next = { ...existing, ...markPatch };
			tr.removeMark(from, to, textStyle);
			const hasValue = Object.values(next).some((v) => v);
			if (hasValue) tr.addMark(from, to, textStyle.create(next));
		}

		if (style.textAlign && (node.type.name === 'paragraph' || node.type.name === 'heading')) {
			tr.setNodeMarkup(pos, undefined, { ...node.attrs, textAlign: style.textAlign });
		}
	});
}

export function applyThemeSnapshotAtPos(
	view: EditorView,
	pos: number,
	theme: EditorThemeDTO
): boolean {
	const $pos = view.state.doc.resolve(pos);
	for (let depth = $pos.depth; depth > 0; depth -= 1) {
		const node = $pos.node(depth);
		if (node.type.name !== 'scene') continue;

		const scenePos = $pos.before(depth);
		const styles = theme.styles ?? {};
		const nextAttrs: Record<string, unknown> = {
			...node.attrs,
			themeId: theme.themeId
		};

		if (styles.pageBg) nextAttrs.pageBg = cloneJson(styles.pageBg);
		if (styles.bodyBg) nextAttrs.bodyBg = cloneJson(styles.bodyBg);
		if (styles.sceneBgm) nextAttrs.sceneBgm = cloneJson(styles.sceneBgm);
		if (styles.sceneLayout) nextAttrs.sceneLayout = cloneJson(normalizeDocumentSceneLayout(styles.sceneLayout));

		const tr = view.state.tr.setNodeMarkup(scenePos, undefined, nextAttrs);
		if (styles.textStyle) {
			const updatedScene = tr.doc.nodeAt(scenePos);
			if (updatedScene) applyTextStyleToScene(tr, scenePos, updatedScene, styles.textStyle);
		}

		view.dispatch(tr);
		return true;
	}
	return false;
}

export function themePreviewStyle(theme: EditorThemeDTO): {
	background: string;
	backgroundImage?: string;
	color: string;
	fontFamily: string;
} {
	const styles = theme.styles ?? {};
	const pageBg = styles.pageBg ?? DEFAULT_PAGE_BG;
	const textStyle = styles.textStyle ?? {};
	const color = textStyle.color ?? styles.textColor ?? '#1f2937';
	const fontFamily = textStyle.fontFamily ?? styles.fontFamily ?? 'Pretendard, sans-serif';

	if (pageBg.type === 'image' && pageBg.imageId) {
		const src = resolveImageSrc(pageBg.imageId);
		return {
			background: pageBg.color ?? DEFAULT_PAGE_BG.color ?? '#f8f6f2',
			backgroundImage: src ? `url("${src}")` : undefined,
			color,
			fontFamily
		};
	}

	return {
		background: pageBg.color ?? DEFAULT_PAGE_BG.color ?? '#f8f6f2',
		color,
		fontFamily
	};
}

export function themeToScenePatch(theme: EditorThemeDTO): Partial<SceneAttrs> & { sceneLayout?: DocumentSceneLayout } {
	const styles = theme.styles ?? {};
	return {
		themeId: theme.themeId,
		pageBg: styles.pageBg ? cloneJson(styles.pageBg) : undefined,
		bodyBg: styles.bodyBg ? cloneJson(styles.bodyBg) : undefined,
		sceneBgm: styles.sceneBgm ? cloneJson(styles.sceneBgm) : undefined,
		sceneLayout: styles.sceneLayout ? cloneJson(normalizeDocumentSceneLayout(styles.sceneLayout)) : undefined
	};
}
