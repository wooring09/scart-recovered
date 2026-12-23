import type { Editor } from '@tiptap/core';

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

export function runEditorCommand(
	editor: Editor,
	skipHistory: boolean,
	build: (chain: ReturnType<Editor['chain']>) => ReturnType<Editor['chain']>
) {
	preserveScrollWhile(() => {
		let chain = editor.chain().focus();
		if (skipHistory) chain = chain.setMeta('addToHistory', false);
		build(chain).run();
	});
}

/** Live preview while dragging the native color picker; commit once on release. */
export function colorInputHandlers(apply: (value: string, skipHistory: boolean) => void) {
	return {
		onmousedown: openColorPicker,
		oninput: (event: Event) => {
			const value = (event.currentTarget as HTMLInputElement).value;
			apply(value, true);
		},
		onchange: (event: Event) => {
			const value = (event.currentTarget as HTMLInputElement).value;
			apply(value, false);
		}
	};
}
