import type { Editor } from '@tiptap/core';
import { Plugin } from '@tiptap/pm/state';
import type { NodeView } from '@tiptap/pm/view';
import { NodeSelection } from '@tiptap/pm/state';
import { syncImageLayoutDom } from './image-layout-normalize';
import { patchImageAlignControls } from './image-align-ui';
import { patchImageResizeHandles } from './image-resize-content-limit';
import {
	applyImageBorderRadius,
	IMAGE_BORDER_RADIUS_PRESETS,
	IMAGE_RADIUS_SLIDER_MAX,
	commitRadiusFromSliderValue,
	maxImageBorderRadiusPx,
	previewRadiusFromSliderValue,
	sliderValueFromRadius
} from './image-radius';

type NodeViewProps = {
	editor: Editor;
	getPos: () => number | undefined;
	node: { attrs: Record<string, unknown> };
	maxWidth?: number;
};

const RADIUS_BAR_SELECTOR = '.novel-image__radius-bar';

export function isRadiusControlTarget(target: EventTarget | null): boolean {
	return target instanceof Element && !!target.closest(RADIUS_BAR_SELECTOR);
}

export function createImageRadiusGuardPlugin() {
	return new Plugin({
		props: {
			handleDOMEvents: {
				mousedown(_view, event) {
					return isRadiusControlTarget(event.target);
				},
				pointerdown(_view, event) {
					return isRadiusControlTarget(event.target);
				},
				dragstart(_view, event) {
					if (!isRadiusControlTarget(event.target)) return false;
					event.preventDefault();
					return true;
				}
			}
		}
	});
}

function commitBorderRadius(editor: Editor, getPos: () => number | undefined, radius: number) {
	const pos = getPos();
	if (pos === undefined) return;
	const node = editor.state.doc.nodeAt(pos);
	if (!node || node.type.name !== 'image') return;
	const tr = editor.state.tr.setNodeMarkup(pos, undefined, { ...node.attrs, borderRadius: radius });
	editor.view.dispatch(tr);
}

function stopButtonEvent(event: Event) {
	event.preventDefault();
	event.stopPropagation();
}

function readImageAnchorRect(container: HTMLElement): DOMRect | null {
	const img = container.querySelector('img');
	const target = img instanceof HTMLElement ? img : container;
	const rect = target.getBoundingClientRect();
	if (rect.width <= 0 || rect.height <= 0) return null;
	return rect;
}

function positionOverlayBar(bar: HTMLElement, container: HTMLElement) {
	const rect = readImageAnchorRect(container);
	if (!rect) {
		bar.hidden = true;
		return;
	}
	bar.hidden = false;
	bar.style.left = `${rect.left + rect.width / 2}px`;
	bar.style.top = `${rect.top + 26}px`;
}

/** 확장 기본 absolute(50%)는 wrapper 정렬 변경 뒤 어긋날 수 있어 img rect 기준 fixed로 맞춘다. */
function positionAlignController(container: HTMLElement) {
	const controller = container.querySelector('[data-resize-image-ui="position-controller"]');
	if (!(controller instanceof HTMLElement)) return;

	const rect = readImageAnchorRect(container);
	if (!rect) return;

	controller.style.position = 'fixed';
	controller.style.left = `${rect.left + rect.width / 2}px`;
	controller.style.top = `${rect.top}px`;
	controller.style.transform = 'translate(-50%, -50%)';
	controller.style.zIndex = '10000';
}

function positionImageEditOverlays(container: HTMLElement, bar?: HTMLElement | null) {
	if (bar) positionOverlayBar(bar, container);
	positionAlignController(container);
}

function createRadiusControls({
	container,
	getRadius,
	getMaxCirclePx,
	onPreview,
	onRadiusChange
}: {
	container: HTMLElement;
	getRadius: () => number;
	getMaxCirclePx: () => number;
	onPreview: (radius: number) => void;
	onRadiusChange: (radius: number) => void;
}) {
	const bar = document.createElement('div');
	bar.className = 'novel-image__radius-bar';
	bar.dataset.resizeImageUi = 'radius-bar';

	const range = document.createElement('input');
	range.type = 'range';
	range.className = 'novel-image__radius-range';
	range.min = '0';
	range.max = String(IMAGE_RADIUS_SLIDER_MAX);
	range.step = '1';
	range.value = String(sliderValueFromRadius(getRadius(), getMaxCirclePx()));
	range.title = '모서리 둥글기';

	const syncRangeValue = () => {
		range.value = String(sliderValueFromRadius(getRadius(), getMaxCirclePx()));
	};

	const presetActiveValue = (radius: number) => {
		const maxCirclePx = getMaxCirclePx();
		if (radius === -1) return -1;
		if (maxCirclePx > 0 && radius >= maxCirclePx - 1) return -1;
		return radius;
	};

	const syncActivePreset = (activeValue: number) => {
		const presetValue = presetActiveValue(activeValue);
		bar.querySelectorAll('.novel-image__radius-btn').forEach((el) => {
			const btn = el as HTMLButtonElement;
			btn.classList.toggle('is-active', btn.dataset.radiusValue === String(presetValue));
		});
	};

	range.addEventListener('input', () => {
		const img = container.querySelector('img');
		if (!img) return;
		const sliderValue = Number(range.value);
		const radius = previewRadiusFromSliderValue(sliderValue, getMaxCirclePx());
		onPreview(radius);
		syncActivePreset(sliderValue >= IMAGE_RADIUS_SLIDER_MAX ? -1 : radius);
	});

	range.addEventListener('change', () => {
		const sliderValue = Number(range.value);
		const radius = commitRadiusFromSliderValue(sliderValue, getMaxCirclePx());
		onRadiusChange(radius);
		syncActivePreset(radius);
	});

	for (const preset of IMAGE_BORDER_RADIUS_PRESETS) {
		const btn = document.createElement('button');
		btn.type = 'button';
		btn.className = 'novel-image__radius-btn';
		btn.textContent = preset.label;
		btn.dataset.radiusValue = String(preset.value);
		btn.addEventListener('mousedown', stopButtonEvent);
		btn.addEventListener('click', (event) => {
			event.preventDefault();
			event.stopPropagation();
			const img = container.querySelector('img');
			if (!img) return;
			onPreview(preset.value);
			onRadiusChange(preset.value);
			range.value = String(sliderValueFromRadius(preset.value, getMaxCirclePx()));
			syncActivePreset(preset.value);
		});
		bar.appendChild(btn);
	}

	bar.appendChild(range);
	syncActivePreset(getRadius());

	return { bar, syncRangeValue, syncActivePreset, reposition: () => positionImageEditOverlays(container, bar) };
}

function attachOverlayPositioning(
	bar: HTMLElement,
	container: HTMLElement,
	editor: Editor,
	reposition: () => void
) {
	reposition();
	const scrollRoot = editor.view.dom.closest('.scene-scroll-content');
	const onMove = () => reposition();
	window.addEventListener('scroll', onMove, true);
	window.addEventListener('resize', onMove, { passive: true });
	scrollRoot?.addEventListener('scroll', onMove, { passive: true });
	return () => {
		window.removeEventListener('scroll', onMove, true);
		window.removeEventListener('resize', onMove);
		scrollRoot?.removeEventListener('scroll', onMove);
	};
}

export function enhanceImageNodeView(view: NodeView, props: NodeViewProps): void {
	const wrapper = view.dom as HTMLElement;
	const container = wrapper.firstElementChild as HTMLElement | null;
	if (!container) return;

	const getImg = () => container.querySelector('img');

	const readRadius = () => {
		const pos = props.getPos();
		if (pos === undefined) return 0;
		const node = props.editor.state.doc.nodeAt(pos);
		return (node?.attrs.borderRadius as number | undefined) ?? 0;
	};

	const readMaxCirclePx = () => {
		const img = getImg();
		if (!img) return 0;
		const width = img.offsetWidth || img.naturalWidth || 0;
		const height = img.offsetHeight || img.naturalHeight || 0;
		return maxImageBorderRadiusPx(width, height);
	};

	const previewRadius = (radius: number) => {
		const img = getImg();
		if (!img) return;
		applyImageBorderRadius(img, radius);
	};

	previewRadius(readRadius());

	let radiusControls: ReturnType<typeof createRadiusControls> | null = null;
	let detachPositioning: (() => void) | null = null;

	const readImageLayoutStyles = () => {
		const pos = props.getPos();
		if (pos === undefined) return { containerStyle: undefined, wrapperStyle: undefined };
		const node = props.editor.state.doc.nodeAt(pos);
		return {
			containerStyle: node?.attrs.containerStyle as string | undefined,
			wrapperStyle: node?.attrs.wrapperStyle as string | undefined
		};
	};

	const syncLayout = () => {
		if (container.dataset.imageResizing === 'true') return;
		const { containerStyle, wrapperStyle } = readImageLayoutStyles();
		syncImageLayoutDom(container, containerStyle, wrapperStyle);
	};

	const syncLayoutAndOverlays = () => {
		syncLayout();
		// flex 정렬 반영 후 rect를 읽기 위해 한 프레임 뒤 재배치
		requestAnimationFrame(() => {
			positionImageEditOverlays(container, radiusControls?.bar);
		});
	};

	const originalUpdate = view.update?.bind(view);
	if (originalUpdate) {
		view.update = (node, decorations, innerDecorations) => {
			const result = originalUpdate(node, decorations, innerDecorations);
			if (result !== false) {
				if (container.dataset.imageResizing !== 'true') {
					syncImageLayoutDom(
						container,
						node.attrs.containerStyle as string | undefined,
						node.attrs.wrapperStyle as string | undefined
					);
				}
				const radius = (node.attrs.borderRadius as number | undefined) ?? 0;
				previewRadius(radius);
				radiusControls?.syncRangeValue();
				radiusControls?.syncActivePreset(radius);
				requestAnimationFrame(() => {
					positionImageEditOverlays(container, radiusControls?.bar);
				});
			}
			return result;
		};
	}

	syncLayout();

	const onContainerClick = () => {
		queueMicrotask(() => syncLayoutAndOverlays());
	};
	container.addEventListener('click', onContainerClick);

	const onWindowResize = () => syncLayoutAndOverlays();
	window.addEventListener('resize', onWindowResize, { passive: true });

	const removeRadiusUi = () => {
		detachPositioning?.();
		detachPositioning = null;
		radiusControls?.bar.remove();
		radiusControls = null;
	};

	const mountRadiusUi = () => {
		if (!container.querySelector('[data-resize-image-ui="position-controller"]')) return;
		patchImageResizeHandles(container, props.editor, props.getPos);
		patchImageAlignControls(container, props.editor, props.getPos, () =>
			queueMicrotask(() => syncLayoutAndOverlays())
		);
		if (radiusControls) {
			positionImageEditOverlays(container, radiusControls.bar);
			return;
		}

		radiusControls = createRadiusControls({
			container,
			getRadius: readRadius,
			getMaxCirclePx: readMaxCirclePx,
			onPreview: previewRadius,
			onRadiusChange: (radius) => commitBorderRadius(props.editor, props.getPos, radius)
		});
		document.body.appendChild(radiusControls.bar);
		detachPositioning = attachOverlayPositioning(
			radiusControls.bar,
			container,
			props.editor,
			radiusControls.reposition
		);
	};

	const observer = new MutationObserver(() => {
		if (container.querySelector('[data-resize-image-ui="position-controller"]')) {
			mountRadiusUi();
		} else {
			removeRadiusUi();
		}
	});

	observer.observe(container, { childList: true, subtree: true });

	const originalDestroy = view.destroy?.bind(view);
	view.destroy = () => {
		container.removeEventListener('click', onContainerClick);
		window.removeEventListener('resize', onWindowResize);
		observer.disconnect();
		removeRadiusUi();
		originalDestroy?.();
	};
}

export function isImageSelected(editor: Editor | null): boolean {
	if (!editor) return false;
	const { selection } = editor.state;
	if (selection instanceof NodeSelection && selection.node.type.name === 'image') return true;
	return editor.isActive('image');
}

export function imageBorderRadius(editor: Editor | null): number {
	if (!editor || !isImageSelected(editor)) return 0;
	return (editor.getAttributes('image').borderRadius as number | undefined) ?? 0;
}
