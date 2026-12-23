/** Slider steps; max value maps linearly to a full circle for the current image. */
export const IMAGE_RADIUS_SLIDER_MAX = 48;

export function maxImageBorderRadiusPx(width: number, height: number): number {
	return Math.max(0, Math.floor(Math.min(width, height) / 2));
}

/** Live preview while dragging — always px, no snap to circle sentinel. */
export function previewRadiusFromSliderValue(value: number, maxCirclePx: number): number {
	if (maxCirclePx <= 0) return 0;
	const clamped = Math.max(0, Math.min(IMAGE_RADIUS_SLIDER_MAX, value));
	return Math.round((clamped / IMAGE_RADIUS_SLIDER_MAX) * maxCirclePx);
}

/** Persist on release; slider max stores responsive circle (`borderRadius: -1`). */
export function commitRadiusFromSliderValue(value: number, maxCirclePx: number): number {
	if (value >= IMAGE_RADIUS_SLIDER_MAX) return -1;
	return previewRadiusFromSliderValue(value, maxCirclePx);
}

export function sliderValueFromRadius(radius: number, maxCirclePx: number): number {
	if (radius === -1) return IMAGE_RADIUS_SLIDER_MAX;
	if (radius === -2 || radius < 0) return 0;
	if (maxCirclePx <= 0) return 0;
	const clamped = Math.min(Math.max(0, radius), maxCirclePx);
	return Math.round((clamped / maxCirclePx) * IMAGE_RADIUS_SLIDER_MAX);
}

export const IMAGE_BORDER_RADIUS_PRESETS: { label: string; value: number }[] = [
	{ label: '기본', value: 0 },
	{ label: '없음', value: -2 },
	{ label: '약함', value: 8 },
	{ label: '보통', value: 16 },
	{ label: '강함', value: 24 },
	{ label: '원형', value: -1 }
];

export function clampImageBorderRadius(
	radius: number,
	width: number,
	height: number
): number {
	if (radius === -2) return 0;
	if (radius < 0) {
		return maxImageBorderRadiusPx(width, height);
	}
	const max = maxImageBorderRadiusPx(width, height);
	return Math.min(Math.max(0, Math.round(radius)), max);
}

export function resolveImageBorderRadius(
	radius: number,
	width: number,
	height: number
): number {
	return clampImageBorderRadius(radius, width, height);
}

export function applyImageBorderRadius(el: HTMLElement, radius: number) {
	if (radius === 0) {
		el.style.borderRadius = '';
		delete el.dataset.borderRadius;
		return;
	}
	if (radius === -2) {
		el.style.borderRadius = '0';
		el.dataset.borderRadius = '0';
		return;
	}
	const img = el instanceof HTMLImageElement ? el : null;
	const width = el.offsetWidth || img?.naturalWidth || 0;
	const height = el.offsetHeight || img?.naturalHeight || 0;
	const resolved = resolveImageBorderRadius(radius, width, height);
	el.style.borderRadius = resolved > 0 ? `${resolved}px` : '0';
	el.dataset.borderRadius = String(resolved);
}
