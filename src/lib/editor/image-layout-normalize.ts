import { Plugin, PluginKey } from '@tiptap/pm/state';
import type { Node as PMNode } from '@tiptap/pm/model';
import { SCENE_IMAGE_MAX_WIDTH_PX } from './image-layout';

export const IMAGE_WRAPPER_STYLE = 'display: flex; justify-content: center; margin: 0; width: 100%;';
export const IMAGE_WRAPPER_FILL = 'display: block; margin: 0; width: 100%;';
export const IMAGE_CONTAINER_DEFAULT = 'width: 100%; height: auto; cursor: pointer; margin: 0 auto;';
export const IMAGE_CONTAINER_FILL =
	'width: 100%; max-width: 100%; height: auto; cursor: pointer; margin: 0;';

/** @deprecated legacy alias */
export const IMAGE_CONTAINER_FULL_WIDTH = IMAGE_CONTAINER_FILL;

const AT_MAX_WIDTH_TOLERANCE_PX = 2;

/** CSS inline style에서 단일 속성 값을 읽는다. `max-width`가 `width`로 오인되지 않도록 선언 단위로 파싱. */
export function readStyleDeclaration(style: string, property: string): string | null {
	const escaped = property.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
	const pattern = new RegExp(`(?:^|;)\\s*${escaped}\\s*:\\s*([^;]+)`, 'i');
	const match = style.match(pattern);
	return match ? match[1].trim() : null;
}

function isAtMaxWidthPx(widthPx: number, maxWidth: number): boolean {
	return widthPx >= maxWidth - AT_MAX_WIDTH_TOLERANCE_PX;
}

export function isImageFillWidthStyle(style: string | null | undefined): boolean {
	if (!style) return false;
	const width = readStyleDeclaration(style, 'width');
	const maxWidth = readStyleDeclaration(style, 'max-width');
	return width === '100%' && maxWidth === '100%';
}

export function containerStyleForFillWidth(): string {
	return IMAGE_CONTAINER_FILL;
}

export function wrapperStyleForFillWidth(): string {
	return IMAGE_WRAPPER_FILL;
}

function stripMargin(style: string): string {
	return style.replace(/\s*margin(?:-(?:top|right|bottom|left))?:\s*[^;]+;?/gi, ' ').replace(/\s+/g, ' ').trim();
}

export function imageContainerHorizontalAlign(style: string): 'left' | 'center' | 'right' {
	const margin = readStyleDeclaration(style, 'margin');
	if (margin) {
		const normalized = margin.replace(/\s+/g, ' ').trim();
		if (/^0\s+auto\s+0\s+0$/i.test(normalized)) return 'left';
		if (/^0\s+0\s+0\s+auto$/i.test(normalized)) return 'right';
	}
	if (/margin:\s*0\s+auto\s+0\s+0/i.test(style)) return 'left';
	if (/margin:\s*0\s+0\s+0\s+auto/i.test(style)) return 'right';
	return 'center';
}

export function imageAlignFromStyles(
	containerStyle?: string | null,
	wrapperStyle?: string | null
): 'left' | 'center' | 'right' {
	if (wrapperStyle) {
		const justify = readStyleDeclaration(wrapperStyle, 'justify-content');
		if (justify === 'flex-start') return 'left';
		if (justify === 'flex-end') return 'right';
		if (justify === 'center') return 'center';
	}
	return imageContainerHorizontalAlign(containerStyle ?? IMAGE_CONTAINER_DEFAULT);
}

function horizontalMarginForAlign(_align: 'left' | 'center' | 'right'): string {
	return '0';
}

function wrapperJustifyContentForAlign(align: 'left' | 'center' | 'right'): string {
	switch (align) {
		case 'left':
			return 'flex-start';
		case 'right':
			return 'flex-end';
		default:
			return 'center';
	}
}

export function wrapperStyleForAlign(align: 'left' | 'center' | 'right'): string {
	return `display: flex; justify-content: ${wrapperJustifyContentForAlign(align)}; margin: 0; width: 100%;`;
}

export function wrapperStyleForContainerAlign(containerStyle: string | null | undefined): string {
	return wrapperStyleForAlign(imageContainerHorizontalAlign(containerStyle ?? IMAGE_CONTAINER_DEFAULT));
}

export function wrapperStyleFromAttrs(
	containerStyle: string | null | undefined,
	wrapperStyle: string | null | undefined
): string {
	return wrapperStyleForAlign(imageAlignFromStyles(containerStyle, wrapperStyle));
}

function applyHorizontalMargin(style: string, align: 'left' | 'center' | 'right'): string {
	const stripped = stripMargin(style).replace(/;\s*$/, '');
	return `${stripped}; margin: ${horizontalMarginForAlign(align)};`.replace(/\s+/g, ' ').trim();
}

export function containerStyleWithHorizontalAlign(
	containerStyle: string | null | undefined,
	align: 'left' | 'center' | 'right'
): string {
	const base = stripMargin((containerStyle ?? IMAGE_CONTAINER_DEFAULT).trim()).replace(/;\s*$/, '');
	return applyHorizontalMargin(base, align);
}

/** DOM에 좌/중/우 정렬을 즉시 반영. wrapper flex 정렬만 사용(margin auto는 overflow 유발). */
export function applyImageHorizontalAlignDom(
	container: HTMLElement,
	align: 'left' | 'center' | 'right'
): void {
	container.style.margin = '0';
	container.style.maxWidth = '100%';

	const wrapper = container.parentElement;
	if (wrapper instanceof HTMLElement) {
		wrapper.style.display = 'flex';
		wrapper.style.justifyContent = wrapperJustifyContentForAlign(align);
		wrapper.style.width = '100%';
		wrapper.style.maxWidth = '100%';
		wrapper.style.margin = '0';
		wrapper.style.minWidth = '0';
		wrapper.style.overflow = 'hidden';
	}
}

/** 부분 너비(px) 저장용 containerStyle. */
export function containerStyleForWidthPx(
	widthPx: number,
	previousStyle?: string | null
): string {
	const base = `width: ${widthPx}px; max-width: 100%; height: auto; cursor: pointer`;
	return applyHorizontalMargin(base, imageContainerHorizontalAlign(previousStyle ?? IMAGE_CONTAINER_DEFAULT));
}

function extractContainerWidthPx(containerStyle: string): number | null {
	const match = containerStyle.match(/width:\s*([0-9.]+)px/i);
	if (!match) return null;
	const value = Number.parseFloat(match[1]);
	return Number.isFinite(value) ? value : null;
}

/** 문서 로드 시에만: 거의 최대 px였던 레거시 저장값을 fill로 마이그레이션. */
export function migrateLegacyNearMaxWidthToFill(
	containerStyle: string | null | undefined,
	maxWidth = SCENE_IMAGE_MAX_WIDTH_PX,
	widthAttr?: number | string | null
): string {
	const base = (containerStyle ?? IMAGE_CONTAINER_DEFAULT).trim();
	if (isImageFillWidthStyle(base)) return IMAGE_CONTAINER_FILL;

	const widthPx = extractContainerWidthPx(base);
	if (widthPx != null && isAtMaxWidthPx(widthPx, maxWidth)) {
		return IMAGE_CONTAINER_FILL;
	}

	const fromAttr =
		typeof widthAttr === 'number'
			? widthAttr
			: typeof widthAttr === 'string'
				? Number.parseFloat(widthAttr)
				: null;
	if (fromAttr != null && Number.isFinite(fromAttr) && isAtMaxWidthPx(fromAttr, maxWidth)) {
		return IMAGE_CONTAINER_FILL;
	}

	return base;
}

export function ensureWrapperStyle(style: string | null | undefined): string {
	const base = (style ?? 'display: flex; justify-content: center; margin: 0;').trim();
	let next = base;
	if (readStyleDeclaration(next, 'width') !== '100%') {
		next = `${next.replace(/;\s*$/, '')}; width: 100%;`;
	}
	if (!readStyleDeclaration(next, 'justify-content')) {
		next = `${next.replace(/;\s*$/, '')}; justify-content: center;`;
	}
	return next;
}

/** 리사이즈 확장이 px를 덮어쓴 뒤, 본문 너비 100% 레이아웃을 DOM에 복원. */
export function applyFillWidthImageDom(container: HTMLElement): void {
	container.dataset.imageFill = 'true';
	container.removeAttribute('data-image-resizing');
	container.style.width = '100%';
	container.style.maxWidth = '100%';
	container.style.margin = '0';

	const img = container.querySelector('img');
	if (img instanceof HTMLElement) {
		img.style.width = '100%';
		img.style.maxWidth = '100%';
		img.style.height = 'auto';
		img.removeAttribute('width');
	}

	const wrapper = container.parentElement;
	if (wrapper instanceof HTMLElement) {
		wrapper.style.display = 'block';
		wrapper.style.width = '100%';
		wrapper.style.margin = '0';
	}
}

/** fill-width 상태에서 px 리사이즈를 시작할 때 DOM을 px 기준으로 전환. */
export function beginImageResizeSession(container: HTMLElement, widthPx: number): void {
	container.dataset.imageResizing = 'true';
	container.removeAttribute('data-image-fill');
	container.style.width = `${widthPx}px`;
	container.style.maxWidth = '100%';
	container.style.margin = '0';

	const img = container.querySelector('img');
	if (img instanceof HTMLElement) {
		img.style.width = '100%';
		img.style.maxWidth = '100%';
		img.style.height = 'auto';
		img.removeAttribute('width');
	}

	const wrapper = container.parentElement;
	if (wrapper instanceof HTMLElement) {
		wrapper.style.display = 'flex';
		wrapper.style.justifyContent = 'center';
		wrapper.style.width = '100%';
		wrapper.style.margin = '0';
	}
}

export function endImageResizeSession(container: HTMLElement, fillWidth: boolean): void {
	container.removeAttribute('data-image-resizing');
	if (fillWidth) {
		container.dataset.imageFill = 'true';
	} else {
		container.removeAttribute('data-image-fill');
	}
}

/** img는 항상 container 너비 100% (뷰어와 동일). */
function syncImgFluidWidth(container: HTMLElement): void {
	const img = container.querySelector('img');
	if (!(img instanceof HTMLElement)) return;
	img.style.width = '100%';
	img.style.maxWidth = '100%';
	img.style.height = 'auto';
	img.removeAttribute('width');
}

function restoreContainerLayoutFromStyle(
	container: HTMLElement,
	containerStyle: string | null | undefined,
	wrapperStyle?: string | null | undefined
): void {
	if (!containerStyle || isImageFillWidthStyle(containerStyle)) return;

	container.removeAttribute('data-image-fill');

	const width = readStyleDeclaration(containerStyle, 'width');
	if (width?.endsWith('px')) {
		container.style.width = width;
	}

	const maxWidth = readStyleDeclaration(containerStyle, 'max-width');
	container.style.maxWidth = maxWidth ?? '100%';

	const align = imageAlignFromStyles(containerStyle, wrapperStyle);
	container.style.margin = '0';

	const wrapper = container.parentElement;
	if (wrapper instanceof HTMLElement) {
		wrapper.style.display = 'flex';
		wrapper.style.justifyContent = wrapperJustifyContentForAlign(align);
		wrapper.style.width = '100%';
		wrapper.style.maxWidth = '100%';
		wrapper.style.margin = '0';
		wrapper.style.minWidth = '0';
		wrapper.style.overflow = 'hidden';
	}
}

/** @deprecated use restoreContainerLayoutFromStyle */
function restoreContainerWidthFromStyle(
	container: HTMLElement,
	containerStyle: string | null | undefined,
	wrapperStyle?: string | null | undefined
): void {
	restoreContainerLayoutFromStyle(container, containerStyle, wrapperStyle);
}

/** @deprecated use syncImageLayoutDom */
export function syncImageDomSizes(container: HTMLElement): void {
	syncImgFluidWidth(container);
}

export function syncImageLayoutDom(
	container: HTMLElement,
	containerStyle: string | null | undefined,
	wrapperStyle?: string | null | undefined
): void {
	if (isImageFillWidthStyle(containerStyle)) {
		applyFillWidthImageDom(container);
		return;
	}
	restoreContainerLayoutFromStyle(container, containerStyle, wrapperStyle);
	syncImgFluidWidth(container);
}

export function normalizeImageContainerStyle(
	containerStyle: string | null | undefined,
	maxWidth = SCENE_IMAGE_MAX_WIDTH_PX,
	widthAttr?: number | string | null
): string {
	const base = (containerStyle ?? IMAGE_CONTAINER_DEFAULT).trim();

	if (isImageFillWidthStyle(base)) {
		return IMAGE_CONTAINER_FILL;
	}

	const widthPx = extractContainerWidthPx(base);
	if (widthPx != null) {
		return applyHorizontalMargin(base, imageContainerHorizontalAlign(base));
	}

	const fromAttr =
		typeof widthAttr === 'number'
			? widthAttr
			: typeof widthAttr === 'string'
				? Number.parseFloat(widthAttr)
				: null;
	if (fromAttr != null && Number.isFinite(fromAttr)) {
		const withWidth = applyHorizontalMargin(
			`width: ${fromAttr}px; max-width: 100%; height: auto; cursor: pointer`,
			imageContainerHorizontalAlign(base)
		);
		return withWidth;
	}

	const widthDecl = readStyleDeclaration(base, 'width');
	const maxWidthDecl = readStyleDeclaration(base, 'max-width');
	if (widthDecl === '100%' && maxWidthDecl !== '100%') {
		return applyHorizontalMargin(base, imageContainerHorizontalAlign(base));
	}

	return base;
}

export function normalizeImageNodeAttrs(
	attrs: Record<string, unknown>,
	maxWidth = SCENE_IMAGE_MAX_WIDTH_PX
): Record<string, unknown> {
	const containerStyle = normalizeImageContainerStyle(
		attrs.containerStyle as string | undefined,
		maxWidth,
		attrs.width as number | string | null | undefined
	);
	const isFill = isImageFillWidthStyle(containerStyle);
	const align = imageAlignFromStyles(
		containerStyle,
		attrs.wrapperStyle as string | undefined
	);
	const wrapperStyle = isFill ? IMAGE_WRAPPER_FILL : wrapperStyleForAlign(align);
	const normalizedContainer = isFill
		? containerStyle
		: containerStyleWithHorizontalAlign(containerStyle, align);
	const widthAttr = isFill ? null : attrs.width;

	if (
		wrapperStyle === attrs.wrapperStyle &&
		normalizedContainer === attrs.containerStyle &&
		(isFill ? attrs.width == null : true)
	) {
		return attrs;
	}

	return {
		...attrs,
		wrapperStyle,
		containerStyle: normalizedContainer,
		width: widthAttr
	};
}

function attrsEqual(a: Record<string, unknown>, b: Record<string, unknown>): boolean {
	return (
		a.wrapperStyle === b.wrapperStyle &&
		a.containerStyle === b.containerStyle &&
		a.width === b.width
	);
}

function docNeedsImageLayoutFix(doc: PMNode, maxWidth: number): boolean {
	let needsFix = false;
	doc.descendants((node) => {
		if (node.type.name !== 'image') return;
		const next = normalizeImageNodeAttrs(node.attrs as Record<string, unknown>, maxWidth);
		if (!attrsEqual(next, node.attrs as Record<string, unknown>)) {
			needsFix = true;
			return false;
		}
	});
	return needsFix;
}

function skipDuringComposition(transactions: readonly import('@tiptap/pm/state').Transaction[]): boolean {
	return transactions.some((tr) => tr.getMeta('composition'));
}

export function createImageLayoutNormalizePlugin(maxWidth = SCENE_IMAGE_MAX_WIDTH_PX) {
	return new Plugin({
		key: new PluginKey('novelImageLayoutNormalize'),
		appendTransaction(transactions, _oldState, newState) {
			if (skipDuringComposition(transactions)) return null;
			if (transactions.some((tr) => tr.getMeta('novelImageLayoutNormalize'))) return null;
			if (transactions.some((tr) => tr.getMeta('novelImageResizeCommit'))) return null;
			if (transactions.some((tr) => tr.getMeta('novelImageAlignCommit'))) return null;
			if (!docNeedsImageLayoutFix(newState.doc, maxWidth)) return null;
			const tr = newState.tr;
			tr.setMeta('novelImageLayoutNormalize', true);
			let changed = false;
			newState.doc.descendants((node, pos) => {
				if (node.type.name !== 'image') return;
				const normalized = normalizeImageNodeAttrs(node.attrs as Record<string, unknown>, maxWidth);
				if (attrsEqual(normalized, node.attrs as Record<string, unknown>)) {
					return;
				}
				tr.setNodeMarkup(pos, undefined, normalized);
				changed = true;
			});
			return changed ? tr : null;
		}
	});
}

export function applyImageLayoutNormalization(
	editor: import('@tiptap/core').Editor,
	maxWidth = SCENE_IMAGE_MAX_WIDTH_PX
): boolean {
	const tr = editor.state.tr;
	let changed = false;

	editor.state.doc.descendants((node, pos) => {
		if (node.type.name !== 'image') return;
		const attrs = node.attrs as Record<string, unknown>;
		const migratedContainer = migrateLegacyNearMaxWidthToFill(
			attrs.containerStyle as string | undefined,
			maxWidth,
			attrs.width as number | string | null | undefined
		);
		const normalized = normalizeImageNodeAttrs(
			migratedContainer === attrs.containerStyle
				? attrs
				: { ...attrs, containerStyle: migratedContainer },
			maxWidth
		);
		if (attrsEqual(normalized, node.attrs as Record<string, unknown>)) {
			return;
		}
		tr.setNodeMarkup(pos, undefined, normalized);
		changed = true;
	});

	if (changed) {
		tr.setMeta('novelImageLayoutNormalize', true);
		editor.view.dispatch(tr);
	}
	return changed;
}
