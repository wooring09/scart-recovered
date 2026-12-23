import type { Editor } from '@tiptap/core';
import type { EditorView } from '@tiptap/pm/view';
import { sceneBgmFromDrag } from './scene-bgm';
import { DEFAULT_PAGE_BG, type PageBackground } from './types';
import { AUDIO_DRAG_MIME, IMAGE_DRAG_MIME, THEME_DRAG_MIME } from './types';
import { applyThemeSnapshotAtPos } from './theme-snapshot';
import type { EditorThemeDTO } from '$lib/server/model/theme';
import {
	isAudioFile,
	isImageFile,
	notifyMediaUploaded,
	pickMediaFile,
	uploadAudioFile,
	uploadImageFile
} from './media-upload';
import { newToast } from '$lib/stores/toast';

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

export function setImageDragData(event: DragEvent, image: DraggedImage, sourceEl?: HTMLElement | null) {
	if (!event.dataTransfer) return;
	event.stopPropagation();
	event.dataTransfer.clearData();
	event.dataTransfer.setData(IMAGE_DRAG_MIME, JSON.stringify(image));
	event.dataTransfer.effectAllowed = 'copy';

	const el =
		sourceEl ??
		(event.currentTarget instanceof HTMLElement ? event.currentTarget : null);
	if (el) {
		const rect = el.getBoundingClientRect();
		event.dataTransfer.setDragImage(el, rect.width / 2, rect.height / 2);
	}

	document.body.classList.add('scart-sidebar-dragging');
}

export function setAudioDragData(event: DragEvent, audio: DraggedAudio, sourceEl?: HTMLElement | null) {
	if (!event.dataTransfer) return;
	event.stopPropagation();
	event.dataTransfer.clearData();
	event.dataTransfer.setData(AUDIO_DRAG_MIME, JSON.stringify(audio));
	event.dataTransfer.effectAllowed = 'copy';

	const el =
		sourceEl ??
		(event.currentTarget instanceof HTMLElement ? event.currentTarget : null);
	if (el) {
		const rect = el.getBoundingClientRect();
		event.dataTransfer.setDragImage(el, rect.width / 2, rect.height / 2);
	}

	document.body.classList.add('scart-sidebar-dragging');
}

export function clearSidebarDragState() {
	document.body.classList.remove('scart-sidebar-dragging');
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
	event.stopPropagation();
	event.dataTransfer.clearData();
	event.dataTransfer.setData(THEME_DRAG_MIME, JSON.stringify(theme));
	event.dataTransfer.effectAllowed = 'copy';
	document.body.classList.add('scart-sidebar-dragging');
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

function insertImageAtPos(
	editor: Editor,
	view: EditorView,
	pos: number,
	image: DraggedImage,
	event?: DragEvent | null
): boolean {
	if (event && shouldSetSceneBackground(event)) {
		if (setScenePageBackgroundAtPos(view, pos, image.imageId)) {
			return true;
		}
	}

	editor
		.chain()
		.insertContentAt(pos, {
			type: 'image',
			attrs: { src: image.src, imageId: image.imageId }
		})
		.run();

	return true;
}

function insertAudioAtPos(
	editor: Editor,
	view: EditorView,
	pos: number,
	audio: DraggedAudio,
	event?: DragEvent | null
): boolean {
	if (event && shouldSetSceneBackground(event)) {
		if (setSceneBgmAtPos(view, pos, sceneBgmFromDrag(audio))) {
			return true;
		}
	}

	editor
		.chain()
		.insertContentAt(pos, {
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

export async function insertUploadedMediaFile(
	editor: Editor,
	view: EditorView,
	file: File,
	pos: number,
	event?: DragEvent | null
): Promise<boolean> {
	if (isImageFile(file)) {
		const uploaded = await uploadImageFile(file);
		if (!uploaded) {
			newToast('error', '이미지 업로드에 실패했습니다.');
			return true;
		}
		notifyMediaUploaded('image', uploaded);
		insertImageAtPos(editor, view, pos, uploaded, event);
		newToast('success', '이미지가 업로드되어 삽입되었습니다.');
		return true;
	}

	if (isAudioFile(file)) {
		const uploaded = await uploadAudioFile(file);
		if (!uploaded) {
			newToast('error', '오디오 업로드에 실패했습니다.');
			return true;
		}
		notifyMediaUploaded('audio', uploaded);
		insertAudioAtPos(
			editor,
			view,
			pos,
			{
				audioId: uploaded.audioId,
				src: uploaded.src,
				name: uploaded.name
			},
			event
		);
		newToast('success', '음악이 업로드되어 삽입되었습니다.');
		return true;
	}

	return false;
}

async function handleExternalFileDrop(
	editor: Editor,
	view: EditorView,
	event: DragEvent,
	moved: boolean
): Promise<boolean> {
	if (moved) return false;
	const file = pickMediaFile(event.dataTransfer?.files ?? null);
	if (!file) return false;

	event.preventDefault();
	event.stopPropagation();

	const coords = view.posAtCoords({ left: event.clientX, top: event.clientY });
	const pos = coords?.pos ?? editor.state.selection.from;
	await insertUploadedMediaFile(editor, view, file, pos, event);
	return true;
}

export function handleEditorPasteMedia(
	editor: Editor,
	view: EditorView,
	event: ClipboardEvent
): boolean {
	const files = event.clipboardData?.files?.length
		? [...event.clipboardData.files]
		: ([...(event.clipboardData?.items ?? [])]
				.map((item) => (item.kind === 'file' ? item.getAsFile() : null))
				.filter((file): file is File => file !== null) as File[]);

	const file = pickMediaFile(files);
	if (!file) return false;

	event.preventDefault();
	const pos = editor.state.selection.from;
	void insertUploadedMediaFile(editor, view, file, pos);
	return true;
}

export function handleEditorImageDrop(
	editor: Editor,
	view: EditorView,
	event: DragEvent,
	moved: boolean,
	themeResolver?: (themeId: string) => EditorThemeDTO | undefined
): boolean {
	if (moved) return false;

	const externalFiles = event.dataTransfer?.files;
	if (externalFiles?.length && !readThemeDragData(event) && !readAudioDragData(event) && !readImageDragData(event)) {
		void handleExternalFileDrop(editor, view, event, moved);
		return true;
	}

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
		const pos = coords?.pos ?? editor.state.selection.from;

		if (coords && shouldSetSceneBackground(event)) {
			if (setSceneBgmAtPos(view, coords.pos, sceneBgmFromDrag(audio))) {
				return true;
			}
		}

		if (!coords) return true;
		insertAudioAtPos(editor, view, pos, audio, event);
		return true;
	}

	const image = readImageDragData(event);
	if (!image) return false;

	event.preventDefault();
	event.stopPropagation();

	const coords = view.posAtCoords({ left: event.clientX, top: event.clientY });
	const pos = coords?.pos ?? editor.state.selection.from;
	if (!coords) return true;

	insertImageAtPos(editor, view, pos, image, event);
	return true;
}
