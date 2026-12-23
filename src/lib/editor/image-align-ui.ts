import type { Editor } from '@tiptap/core';
import {
	applyImageHorizontalAlignDom,
	containerStyleForWidthPx,
	containerStyleWithHorizontalAlign,
	isImageFillWidthStyle,
	wrapperStyleForAlign
} from './image-layout-normalize';
import { measureSceneImageContentWidth } from './image-layout';

const ALIGN_PATCHED_ATTR = 'data-novel-align-patched';
const ALIGN_ICON_PATCHED_ATTR = 'data-novel-align-icon-patched';

const ALIGN_ORDER = ['left', 'center', 'right'] as const;
type HorizontalAlign = (typeof ALIGN_ORDER)[number];

export function commitImageHorizontalAlign(
	container: HTMLElement,
	editor: Editor,
	getPos: () => number | undefined,
	align: HorizontalAlign
): void {
	const pos = getPos();
	if (pos === undefined) return;
	const node = editor.state.doc.nodeAt(pos);
	if (!node || node.type.name !== 'image') return;

	const prevStyle = node.attrs.containerStyle as string | undefined;
	let baseStyle = prevStyle;
	let widthAttr = node.attrs.width as number | null | undefined;

	if (isImageFillWidthStyle(prevStyle) || widthAttr == null) {
		const slotWidth = measureSceneImageContentWidth(container);
		const widthPx = Math.min(container.clientWidth, slotWidth);
		if (widthPx <= 0) return;
		baseStyle = containerStyleForWidthPx(widthPx, prevStyle);
		widthAttr = widthPx;
		container.removeAttribute('data-image-fill');
		container.style.width = `${widthPx}px`;
		container.style.maxWidth = '100%';
	}

	const containerStyle = containerStyleWithHorizontalAlign(baseStyle, align);
	const wrapperStyle = wrapperStyleForAlign(align);

	if (
		containerStyle === node.attrs.containerStyle &&
		wrapperStyle === node.attrs.wrapperStyle
	) {
		applyImageHorizontalAlignDom(container, align);
		return;
	}

	applyImageHorizontalAlignDom(container, align);

	const tr = editor.state.tr;
	tr.setMeta('novelImageAlignCommit', true);
	editor.view.dispatch(
		tr.setNodeMarkup(pos, undefined, {
			...node.attrs,
			width: widthAttr ?? node.attrs.width,
			containerStyle,
			wrapperStyle
		})
	);
}

/** 정렬 아이콘 클릭을 직접 처리. (capture stopPropagation이 확장 핸들러를 막던 문제 회피) */
export function patchImageAlignControls(
	container: HTMLElement,
	editor: Editor,
	getPos: () => number | undefined,
	onAligned: () => void
): void {
	container
		.querySelectorAll(
			`[data-resize-image-ui="position-controller"]:not([${ALIGN_PATCHED_ATTR}])`
		)
		.forEach((controller) => {
			controller.setAttribute(ALIGN_PATCHED_ATTR, '1');

			controller.addEventListener('click', (event) => {
				event.stopPropagation();
			});

			const icons = controller.querySelectorAll('img');
			icons.forEach((icon, index) => {
				if (index >= ALIGN_ORDER.length) return;
				if (icon.hasAttribute(ALIGN_ICON_PATCHED_ATTR)) return;
				icon.setAttribute(ALIGN_ICON_PATCHED_ATTR, '1');

				const align = ALIGN_ORDER[index];
				icon.addEventListener('click', (event) => {
					event.preventDefault();
					event.stopPropagation();
					commitImageHorizontalAlign(container, editor, getPos, align);
					queueMicrotask(onAligned);
				});
			});
		});
}
