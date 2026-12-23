import type { Editor } from '@tiptap/core';
import type { EditorView } from '@tiptap/pm/view';
import { sceneBgmFromDrag } from './scene-bgm';
import { DEFAULT_PAGE_BG, type PageBackground } from './types';
import { AUDIO_DRAG_MIME, IMAGE_DRAG_MIME, THEME_DRAG_MIME } from './types';
import { applyThemeSnapshotAtPos } from './theme-snapshot';
import type { EditorThemeDTO } from '$lib/server/model/theme';

export type DraggedImage = {
	imageId: string;
	src: string;
};

export type DraggedAudio = {
	audioId: string;
	src: string;
	name?: string;
	autoPlay?: boolean;
};

export function setImageDragData(event: DragEvent, image: DraggedImage) {
	if (!event.dataTransfer) return;
	event.dataTransfer.clearData();
	event.dataTransfer.setData(IMAGE_DRAG_MIME, JSON.stringify(image));
	event.dataTransfer.effectAllowed = 'copy';
}

export function setAudioDragData(event: DragEvent, audio: DraggedAudio) {
	if (!event.dataTransfer) return;
	event.dataTransfer.clearData();
	event.dataTransfer.setData(AUDIO_DRAG_MIME, JSON.stringify(audio));
	event.dataTransfer.effectAllowed = 'copy';
}

export function readImageDragData(event: DragEvent): DraggedImage | null {
	const raw = event.dataTransfer?.getData(IMAGE_DRAG_MIME);
	if (!raw) return null;
	try {
		const parsed = JSON.parse(raw) as DraggedImage;
		if (!parsed.imageId || !parsed.src) return null;
		return parsed;
	} catch {
		return null;
	}
}

export function readAudioDragData(event: DragEvent): DraggedAudio | null {
	const raw = event.dataTransfer?.getData(AUDIO_DRAG_MIME);
	if (!raw) return null;
	try {
		const parsed = JSON.parse(raw) as DraggedAudio;
		if (!parsed.audioId || !parsed.src) return null;
		return parsed;
	} catch {
		return null;
	}
}

function dropTargetElement(event: DragEvent): HTMLElement | null {
	const target = event.target;
	return target instanceof HTMLElement ? target : null;
}

export function setThemeDragData(event: DragEvent, theme: Pick<EditorThemeDTO, 'themeId' | 'name'>) {
	if (!event.dataTransfer) return;
	event.dataTransfer.clearData();
	event.dataTransfer.setData(THEME_DRAG_MIME, JSON.stringify(theme));
	event.dataTransfer.effectAllowed = 'copy';
}

export function readThemeDragData(event: DragEvent): Pick<EditorThemeDTO, 'themeId' | 'name'> | null {
	const raw = event.dataTransfer?.getData(THEME_DRAG_MIME);
	if (!raw) return null;
	try {
		const parsed = JSON.parse(raw) as Pick<EditorThemeDTO, 'themeId' | 'name'>;
		if (!parsed.themeId) return null;
		return parsed;
	} catch {
		return null;
	}
}

function shouldApplyThemeToScene(event: DragEvent): boolean {
	const el = dropTargetElement(event);
	if (!el) return false;
	if (el.closest('.sidebar, .panel, .toolbar, .strip')) return false;
	if (el.closest('[data-type="novel-title"], [data-type="novel-author"]')) return false;
	return el.closest('.novel-scene') !== null;
}

/** Drop on canvas margins / scene chrome — set page background or scene BGM. */
function shouldSetSceneBackground(event: DragEvent): boolean {
	const el = dropTargetElement(event);
	if (!el) return false;
	if (el.closest('.sidebar, .panel, .toolbar, .strip')) return false;
	if (el.closest('.novel-scene__body')) return false;
	if (el.closest('[data-type="novel-title"], [data-type="novel-author"]')) return false;
	if (el.closest('img, p, h2, h3, .novel-audio, .ProseMirror-gapcursor')) return false;
	return el.closest('.novel-editor__main, .scene-scroll-content, .tiptap, .novel-scene') !== null;
}

function normalizePageBg(raw: unknown): PageBackground {
	if (raw && typeof raw === 'object') {
		return { ...DEFAULT_PAGE_BG, ...(raw as PageBackground) };
	}
	return { ...DEFAULT_PAGE_BG };
}

export function setScenePageBackgroundAtPos(view: EditorView, pos: number, imageId: string): boolean {
	const $pos = view.state.doc.resolve(pos);
	for (let depth = $pos.depth; depth > 0; depth -= 1) {
		const node = $pos.node(depth);
		if (node.type.name !== 'scene') continue;

		const scenePos = $pos.before(depth);
		const pageBg: PageBackground = {
			...normalizePageBg(node.attrs.pageBg),
			type: 'image',
			imageId
		};

		view.dispatch(
			view.state.tr.setNodeMarkup(scenePos, undefined, {
				...node.attrs,
				pageBg
			})
		);
		return true;
	}
	return false;
}

export function setSceneBgmAtPos(
	view: EditorView,
	pos: number,
	bgm: ReturnType<typeof sceneBgmFromDrag>
): boolean {
	const $pos = view.state.doc.resolve(pos);
	for (let depth = $pos.depth; depth > 0; depth -= 1) {
		const node = $pos.node(depth);
		if (node.type.name !== 'scene') continue;

		const scenePos = $pos.before(depth);
		view.dispatch(
			view.state.tr.setNodeMarkup(scenePos, undefined, {
				...node.attrs,
				sceneBgm: bgm
			})
		);
		return true;
	}
	return false;
}

export function handleEditorImageDrop(
	editor: Editor,
	view: EditorView,
	event: DragEvent,
	moved: boolean,
	themeResolver?: (themeId: string) => EditorThemeDTO | undefined
): boolean {
	if (moved) return false;

	const themeDrag = readThemeDragData(event);
	if (themeDrag) {
		event.preventDefault();
		event.stopPropagation();
		if (!shouldApplyThemeToScene(event)) return true;
		const coords = view.posAtCoords({ left: event.clientX, top: event.clientY });
		if (!coords) return true;
		const theme = themeResolver?.(themeDrag.themeId);
		if (theme && applyThemeSnapshotAtPos(view, coords.pos, theme)) return true;
		editor.chain().focus().setSceneAttrs({ themeId: themeDrag.themeId }).run();
		return true;
	}

	const audio = readAudioDragData(event);
	if (audio) {
		event.preventDefault();
		event.stopPropagation();
		const coords = view.posAtCoords({ left: event.clientX, top: event.clientY });

		if (shouldSetSceneBackground(event)) {
			if (coords && setSceneBgmAtPos(view, coords.pos, sceneBgmFromDrag(audio))) {
				return true;
			}
		}

		if (!coords) return true;
		editor
			.chain()
			.insertContentAt(coords.pos, {
				type: 'audio',
				attrs: {
					src: audio.src,
					audioId: audio.audioId,
					name: audio.name ?? null,
					loop: true,
					volume: 0.6,
					autoPlay: audio.autoPlay ?? true
				}
			})
			.run();
		return true;
	}

	const image = readImageDragData(event);
	if (!image) return false;

	event.preventDefault();
	event.stopPropagation();

	const coords = view.posAtCoords({ left: event.clientX, top: event.clientY });

	if (shouldSetSceneBackground(event)) {
		if (coords && setScenePageBackgroundAtPos(view, coords.pos, image.imageId)) {
			return true;
		}
	}

	if (!coords) return true;

	editor
		.chain()
		.insertContentAt(coords.pos, {
			type: 'image',
			attrs: { src: image.src, imageId: image.imageId }
		})
		.run();

	return true;
}
