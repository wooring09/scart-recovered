import type { Editor } from '@tiptap/core';
import {
	beginImageResizeSession,
	containerStyleForFillWidth,
	containerStyleForWidthPx,
	endImageResizeSession,
	wrapperStyleForFillWidth,
	wrapperStyleFromAttrs
} from './image-layout-normalize';
import { sceneImageEffectiveMaxWidth } from './image-layout';

const MIN_IMAGE_WIDTH_PX = 64;
const PATCHED_ATTR = 'data-novel-resize-patched';
const AT_MAX_TOLERANCE_PX = 2;

function clampWidth(width: number, max: number): number {
	return Math.max(MIN_IMAGE_WIDTH_PX, Math.min(max, Math.round(width)));
}

function setLiveWidth(container: HTMLElement, widthPx: number): void {
	container.style.width = `${widthPx}px`;
	container.style.maxWidth = '100%';
	const img = container.querySelector('img');
	if (img instanceof HTMLElement) {
		img.style.width = '100%';
		img.style.maxWidth = '100%';
		img.style.height = 'auto';
		img.removeAttribute('width');
	}
}

function commitImageWidth(
	container: HTMLElement,
	editor: Editor,
	getPos: () => number | undefined,
	widthPx: number,
	maxW: number
): void {
	const pos = getPos();
	if (pos === undefined) return;
	const node = editor.state.doc.nodeAt(pos);
	if (!node || node.type.name !== 'image') return;

	const clamped = clampWidth(widthPx, maxW);
	const atMax = clamped >= maxW - AT_MAX_TOLERANCE_PX;

	endImageResizeSession(container, atMax);
	setLiveWidth(container, atMax ? maxW : clamped);

	const tr = editor.state.tr;
	tr.setMeta('novelImageResizeCommit', true);

	if (atMax) {
		const containerStyle = containerStyleForFillWidth();
		const wrapperStyle = wrapperStyleForFillWidth();
		if (
			containerStyle === node.attrs.containerStyle &&
			wrapperStyle === node.attrs.wrapperStyle &&
			node.attrs.width == null
		) {
			return;
		}
		editor.view.dispatch(
			tr.setNodeMarkup(pos, undefined, {
				...node.attrs,
				width: null,
				containerStyle,
				wrapperStyle
			})
		);
		return;
	}

	const containerStyle = containerStyleForWidthPx(
		clamped,
		node.attrs.containerStyle as string | undefined
	);
	const wrapperStyle = wrapperStyleFromAttrs(
		node.attrs.containerStyle as string | undefined,
		node.attrs.wrapperStyle as string | undefined
	);
	if (
		containerStyle === node.attrs.containerStyle &&
		wrapperStyle === node.attrs.wrapperStyle &&
		node.attrs.width === clamped
	) {
		return;
	}

	editor.view.dispatch(
		tr.setNodeMarkup(pos, undefined, {
			...node.attrs,
			width: clamped,
			containerStyle,
			wrapperStyle
		})
	);
}

function pointerClientX(event: MouseEvent | TouchEvent): number {
	if ('touches' in event) return event.touches[0]?.clientX ?? 0;
	return event.clientX;
}

function startResize(
	event: MouseEvent | TouchEvent,
	handle: Element,
	container: HTMLElement,
	editor: Editor,
	getPos: () => number | undefined
): void {
	event.preventDefault();
	event.stopImmediatePropagation();

	const handles = Array.from(
		container.querySelectorAll('[data-resize-image-ui="resize-handle"]')
	);
	const index = handles.indexOf(handle);
	if (index < 0) return;

	const maxW = sceneImageEffectiveMaxWidth(container);
	const startX = pointerClientX(event);
	const startWidth = container.clientWidth;
	beginImageResizeSession(container, startWidth);

	const widthFromPointer = (clientX: number) => {
		const deltaX = index % 2 === 0 ? -(clientX - startX) : clientX - startX;
		return clampWidth(startWidth + deltaX, maxW);
	};

	let rafId = 0;
	let pendingWidth: number | null = null;
	let lastWidth = startWidth;

	const flush = () => {
		rafId = 0;
		if (pendingWidth == null) return;
		lastWidth = pendingWidth;
		setLiveWidth(container, pendingWidth);
		pendingWidth = null;
	};

	const schedule = (width: number) => {
		pendingWidth = width;
		if (!rafId) rafId = requestAnimationFrame(flush);
	};

	const onMove = (e: MouseEvent | TouchEvent) => {
		if ('cancelable' in e && e.cancelable) e.preventDefault();
		schedule(widthFromPointer(pointerClientX(e)));
	};

	const onEnd = () => {
		document.removeEventListener('mousemove', onMove);
		document.removeEventListener('mouseup', onEnd);
		document.removeEventListener('touchmove', onMove);
		document.removeEventListener('touchend', onEnd);
		document.removeEventListener('touchcancel', onEnd);
		if (rafId) cancelAnimationFrame(rafId);
		flush();
		commitImageWidth(container, editor, getPos, lastWidth, maxW);
	};

	document.addEventListener('mousemove', onMove);
	document.addEventListener('mouseup', onEnd);
	document.addEventListener('touchmove', onMove, { passive: false });
	document.addEventListener('touchend', onEnd);
	document.addEventListener('touchcancel', onEnd);
}

/** 본문 가용 너비까지 연속 리사이즈. 최대에 도달하면 width 100%로 저장해 화면 너비에 따라 함께 늘어남. */
export function patchImageResizeHandles(
	container: HTMLElement,
	editor: Editor,
	getPos: () => number | undefined
): void {
	container
		.querySelectorAll(`[data-resize-image-ui="resize-handle"]:not([${PATCHED_ATTR}])`)
		.forEach((handle) => {
			handle.setAttribute(PATCHED_ATTR, '1');
			handle.addEventListener(
				'mousedown',
				(e) => startResize(e as MouseEvent, handle, container, editor, getPos),
				{ capture: true }
			);
			handle.addEventListener(
				'touchstart',
				(e) => startResize(e as TouchEvent, handle, container, editor, getPos),
				{ capture: true, passive: false }
			);
		});
}
