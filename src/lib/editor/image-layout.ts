/** 본문(max-width 42rem) 기준 참고 너비(px). 실제 한도는 DOM 측정값 사용. */
export const SCENE_IMAGE_MAX_WIDTH_PX = 632;

/** 이미지가 들어가는 본문 행의 가용 너비(px). */
export function measureSceneImageContentWidth(from: HTMLElement): number {
	const wrapper = from.parentElement;
	const slot = wrapper?.parentElement;

	if (slot instanceof HTMLElement) {
		const slotWidth = slot.clientWidth;
		if (slotWidth > 0) return slotWidth;
	}

	const content = from.closest('.novel-scene__body-content');
	if (content instanceof HTMLElement) {
		const contentWidth = content.clientWidth;
		if (contentWidth > 0) return contentWidth;
	}

	const body = from.closest('.novel-scene__body');
	if (body instanceof HTMLElement) {
		const bodyWidth = body.clientWidth;
		if (bodyWidth > 0) return bodyWidth;
	}

	return SCENE_IMAGE_MAX_WIDTH_PX;
}

/** 리사이즈 드래그 상한(px). */
export function sceneImageEffectiveMaxWidth(from: HTMLElement): number {
	return measureSceneImageContentWidth(from);
}
