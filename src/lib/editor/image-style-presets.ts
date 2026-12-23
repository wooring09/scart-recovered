import type { JSONContent } from '@tiptap/core';
import { SCENE_IMAGE_MAX_WIDTH_PX } from './image-layout';
import { resolveImageBorderRadius } from './image-radius';
import {
	IMAGE_CONTAINER_FILL,
	IMAGE_WRAPPER_FILL,
	isImageFillWidthStyle,
	normalizeImageContainerStyle,
	wrapperStyleForFillWidth,
	wrapperStyleFromAttrs
} from './image-layout-normalize';

function readBorderRadius(attrs?: JSONContent['attrs']): number {
	const raw = attrs?.borderRadius;
	if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
	if (typeof raw === 'string') {
		const parsed = Number.parseFloat(raw);
		return Number.isFinite(parsed) ? parsed : 0;
	}
	return 0;
}

function imgRadiusStyle(attrs?: JSONContent['attrs']): string {
	const stored = readBorderRadius(attrs);
	if (stored === -2) return 'border-radius:0;';
	if (stored === 0) return 'border-radius:0.5rem;';

	const containerStyle = typeof attrs?.containerStyle === 'string' ? attrs.containerStyle : '';
	const widthMatch = containerStyle.match(/width:\s*([0-9.]+)px/);
	const width =
		widthMatch?.[1] != null
			? Number(widthMatch[1])
			: isImageFillWidthStyle(containerStyle)
				? SCENE_IMAGE_MAX_WIDTH_PX
				: typeof attrs?.width === 'number'
					? attrs.width
					: 320;

	if (stored < 0) {
		return `border-radius:${resolveImageBorderRadius(stored, width, width)}px;`;
	}
	return `border-radius:${stored}px;`;
}

export function imageReaderLayout(attrs?: JSONContent['attrs']): {
	wrapper: string;
	container: string;
	img: string;
} {
	const containerStyle = typeof attrs?.containerStyle === 'string' ? attrs.containerStyle : null;
	const wrapperStyle = typeof attrs?.wrapperStyle === 'string' ? attrs.wrapperStyle : null;
	const imgBase = `width: 100%; height: auto; display: block; ${imgRadiusStyle(attrs)}`;

	if (containerStyle || wrapperStyle) {
		const normalizedContainer = normalizeImageContainerStyle(
			containerStyle ?? IMAGE_CONTAINER_FILL,
			SCENE_IMAGE_MAX_WIDTH_PX,
			attrs?.width
		);
		const isFill = isImageFillWidthStyle(normalizedContainer);
		const normalizedWrapper = isFill
			? wrapperStyleForFillWidth()
			: wrapperStyleFromAttrs(normalizedContainer, wrapperStyle);
		return {
			wrapper: `${normalizedWrapper} max-width: 100%; box-sizing: border-box;`,
			container: `${normalizedContainer} box-sizing: border-box;`,
			img: imgBase
		};
	}

	const width = attrs?.width;
	if (typeof width === 'number' && width > 0) {
		return {
			wrapper: 'display: flex; justify-content: center; margin: 0; max-width: 100%;',
			container: `width: ${width}px; height: auto; max-width: 100%; margin: 0 auto;`,
			img: imgBase
		};
	}

	return {
		wrapper: '',
		container: '',
		img: imgBase
	};
}
