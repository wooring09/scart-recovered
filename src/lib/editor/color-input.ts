/** Prevent focus scroll when opening the native color picker. */
export function openColorPicker(event: MouseEvent) {
	event.preventDefault();
	const input = event.currentTarget;
	if (input instanceof HTMLInputElement) {
		input.showPicker?.();
	}
}

export function preserveScrollWhile(run: () => void, rootSelector = '.novel-editor .scene-scroll-content') {
	const root = document.querySelector<HTMLElement>(rootSelector);
	const scrollTop = root?.scrollTop ?? 0;
	const windowY = window.scrollY;

	run();

	requestAnimationFrame(() => {
		if (root) root.scrollTop = scrollTop;
		if (window.scrollY !== windowY) window.scrollTo(0, windowY);
	});
}
