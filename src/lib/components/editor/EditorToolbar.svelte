<script lang="ts">
	import type { Editor } from '@tiptap/core';
	import { colorInputHandlers, runEditorCommand, preserveScrollWhile } from '$lib/editor/color-input';
	import { FONT_SIZE_PRESETS } from '$lib/editor/extensions/font-size';
	import {
		FONT_PRESETS,
		LETTER_SPACING_PRESETS,
		LINE_HEIGHT_PRESETS,
		type TextAlign
	} from '$lib/editor/text-style-presets';
	import { getSceneIndex } from '$lib/editor/scene-commands';
	import { IMAGE_BORDER_RADIUS_PRESETS } from '$lib/editor/image-radius';
	import { imageBorderRadius, isImageSelected } from '$lib/editor/image-radius-ui';

	let {
		editor,
		saving = false,
		onSave
	}: {
		editor: Editor | null;
		saving?: boolean;
		onSave: () => void;
	} = $props();

	let tick = $state(0);

	$effect(() => {
		if (!editor) return;
		const onUpdate = () => {
			tick += 1;
		};
		editor.on('selectionUpdate', onUpdate);
		editor.on('transaction', onUpdate);
		return () => {
			editor.off('selectionUpdate', onUpdate);
			editor.off('transaction', onUpdate);
		};
	});

	const canMergeScene = $derived.by(() => {
		void tick;
		if (!editor) return false;
		return getSceneIndex(editor.state.selection.$from) > 0;
	});

	function run(fn: () => void) {
		fn();
		tick += 1;
	}

	function runPreservingScroll(fn: () => void) {
		preserveScrollWhile(() => run(fn));
	}

	const currentFontSize = $derived.by(() => {
		void tick;
		if (!editor) return '';
		return editor.getAttributes('textStyle').fontSize ?? '';
	});

	const currentFontFamily = $derived.by(() => {
		void tick;
		if (!editor) return '';
		return editor.getAttributes('textStyle').fontFamily ?? '';
	});

	const currentLetterSpacing = $derived.by(() => {
		void tick;
		if (!editor) return '';
		return editor.getAttributes('textStyle').letterSpacing ?? '';
	});

	const currentLineHeight = $derived.by(() => {
		void tick;
		if (!editor) return '';
		return editor.getAttributes('textStyle').lineHeight ?? '';
	});

	const alignments: { id: TextAlign; icon: string; label: string }[] = [
		{ id: 'left', icon: 'format_align_left', label: '왼쪽 정렬' },
		{ id: 'center', icon: 'format_align_center', label: '가운데 정렬' },
		{ id: 'right', icon: 'format_align_right', label: '오른쪽 정렬' }
	];

	function setFontSize(value: string) {
		if (!editor) return;
		runPreservingScroll(() => {
			if (!value) editor.chain().unsetFontSize().run();
			else editor.chain().setFontSize(value).run();
		});
	}

	function setFontFamily(value: string) {
		if (!editor) return;
		runPreservingScroll(() => {
			if (!value) editor.chain().unsetInlineFontFamily().run();
			else editor.chain().setInlineFontFamily(value).run();
		});
	}

	function setLetterSpacing(value: string) {
		if (!editor) return;
		runPreservingScroll(() => {
			if (!value) editor.chain().unsetInlineLetterSpacing().run();
			else editor.chain().setInlineLetterSpacing(value).run();
		});
	}

	function setLineHeight(value: string) {
		if (!editor) return;
		runPreservingScroll(() => {
			if (!value) editor.chain().unsetInlineLineHeight().run();
			else editor.chain().setInlineLineHeight(value).run();
		});
	}

	function setTextAlign(value: TextAlign) {
		if (!editor) return;
		runPreservingScroll(() => {
			editor.chain().focus().setTextAlign(value).run();
		});
	}

	const imageActive = $derived.by(() => {
		void tick;
		return isImageSelected(editor);
	});

	const currentImageRadius = $derived.by(() => {
		void tick;
		return imageBorderRadius(editor);
	});

	function setImageBorderRadius(value: number) {
		if (!editor || !imageActive) return;
		runPreservingScroll(() => {
			editor.chain().focus().updateAttributes('image', { borderRadius: value }).run();
		});
	}
</script>

{#if editor}
	<div class="toolbar" data-tick={tick}>
		<button
			type="button"
			class="tool"
			class:active={editor.isActive('bold')}
			onclick={() => run(() => editor.chain().focus().toggleBold().run())}
		>
			<span class="material-symbols-outlined">format_bold</span>
		</button>
		<button
			type="button"
			class="tool"
			class:active={editor.isActive('italic')}
			onclick={() => run(() => editor.chain().focus().toggleItalic().run())}
		>
			<span class="material-symbols-outlined">format_italic</span>
		</button>
		<button
			type="button"
			class="tool"
			class:active={editor.isActive('heading', { level: 2 })}
			onclick={() => run(() => editor.chain().focus().toggleHeading({ level: 2 }).run())}
		>
			<span class="material-symbols-outlined">title</span>
		</button>
		<button
			type="button"
			class="tool"
			title="Shift+Enter"
			onclick={() => run(() => editor.chain().focus().splitScene().run())}
		>
			<span class="material-symbols-outlined">vertical_split</span>
			분할
		</button>
		<button
			type="button"
			class="tool"
			disabled={!canMergeScene}
			title="구간 맨 앞에서 Backspace"
			onclick={() => run(() => editor.chain().focus().mergeSceneWithPrevious().run())}
		>
			<span class="material-symbols-outlined">merge</span>
			병합
		</button>
		<label class="tool color">
			<span class="material-symbols-outlined">format_color_text</span>
			<input
				type="color"
				value={editor.getAttributes('textStyle').color ?? '#111827'}
				{...colorInputHandlers((value, skipHistory) =>
					runEditorCommand(editor!, skipHistory, (chain) => chain.setColor(value))
				)}
			/>
		</label>
		<div class="highlight-control">
			<label class="highlight-color" title="텍스트 배경색">
				<span class="material-symbols-outlined">ink_highlighter</span>
				<input
					type="color"
					value={editor.getAttributes('highlight').color ?? '#fff59d'}
					{...colorInputHandlers((value, skipHistory) =>
						runEditorCommand(editor!, skipHistory, (chain) =>
							chain.setHighlight({ color: value })
						))}
				/>
			</label>
			<button
				type="button"
				class="highlight-clear"
				title="텍스트 배경 없음"
				onclick={() =>
					runPreservingScroll(() => editor.chain().focus().unsetHighlight().run())
				}
			>
				<span class="swatch-transparent" aria-hidden="true"></span>
			</button>
		</div>
		<label class="tool size">
			<span class="material-symbols-outlined">format_size</span>
			<select value={currentFontSize} onchange={(e) => setFontSize(e.currentTarget.value)}>
				<option value="">크기</option>
				{#each FONT_SIZE_PRESETS as preset (preset.value)}
					<option value={preset.value}>{preset.label}</option>
				{/each}
			</select>
		</label>
		<label class="tool size" title="폰트">
			<span class="material-symbols-outlined">font_download</span>
			<select value={currentFontFamily} onchange={(e) => setFontFamily(e.currentTarget.value)}>
				<option value="">폰트</option>
				{#each FONT_PRESETS as preset (preset.label)}
					{#if preset.value}
						<option value={preset.value}>{preset.label}</option>
					{/if}
				{/each}
			</select>
		</label>
		<label class="tool size" title="자간">
			<span class="material-symbols-outlined">format_letter_spacing</span>
			<select value={currentLetterSpacing} onchange={(e) => setLetterSpacing(e.currentTarget.value)}>
				<option value="">자간</option>
				{#each LETTER_SPACING_PRESETS as preset (preset.label)}
					{#if preset.value}
						<option value={preset.value}>{preset.label}</option>
					{/if}
				{/each}
			</select>
		</label>
		<label class="tool size" title="행간">
			<span class="material-symbols-outlined">format_line_spacing</span>
			<select value={currentLineHeight} onchange={(e) => setLineHeight(e.currentTarget.value)}>
				<option value="">행간</option>
				{#each LINE_HEIGHT_PRESETS as preset (preset.label)}
					{#if preset.value}
						<option value={preset.value}>{preset.label}</option>
					{/if}
				{/each}
			</select>
		</label>
		{#each alignments as item (item.id)}
			<button
				type="button"
				class="tool"
				class:active={editor.isActive({ textAlign: item.id })}
				title={item.label}
				aria-label={item.label}
				onclick={() => setTextAlign(item.id)}
			>
				<span class="material-symbols-outlined">{item.icon}</span>
			</button>
		{/each}
		{#if imageActive}
			<label class="tool size" title="이미지 모서리">
				<span class="material-symbols-outlined">rounded_corner</span>
				<select
					value={String(currentImageRadius)}
					onchange={(e) => setImageBorderRadius(Number(e.currentTarget.value))}
				>
					{#each IMAGE_BORDER_RADIUS_PRESETS as preset (preset.label)}
						<option value={preset.value}>{preset.label}</option>
					{/each}
				</select>
			</label>
		{/if}
		<div class="toolbar__end">
			<button type="button" class="tool save" disabled={saving} onclick={onSave}>
				<span class="material-symbols-outlined">save</span>
				{saving ? '저장 중…' : '저장'}
			</button>
		</div>
	</div>
{/if}

<style>
	.toolbar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.35rem;
		padding: 0.5rem 0.75rem;
		border-bottom: 1px solid var(--border-color);
		background: var(--bg-primary);
		flex-shrink: 0;
		min-width: 0;
		position: sticky;
		top: 0;
		z-index: 2;
	}

	.toolbar__end {
		margin-left: auto;
		display: inline-flex;
		align-items: center;
		flex-shrink: 0;
	}

	.tool.save {
		margin-left: 0;
		padding: 0.45rem 0.8rem;
		background: rgba(150, 89, 255, 0.08);
		color: var(--symbol-color);
	}


	.tool.save:hover:not(:disabled) {
		background: rgba(150, 89, 255, 0.14);
	}

	.tool.save:disabled {
		opacity: 0.6;
		cursor: wait;
	}

	.tool {
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
		height: 2rem;
		padding: 0 0.5rem;
		border: none;
		border-radius: 0.4rem;
		background: transparent;
		color: var(--text-secondary);
		font-size: 0.8125rem;
		font-weight: 600;
		cursor: pointer;
	}

	.tool:hover,
	.tool.active {
		background: rgba(150, 89, 255, 0.1);
		color: var(--symbol-color);
	}

	.tool:disabled {
		opacity: 0.45;
		cursor: not-allowed;
	}

	.tool:disabled:hover {
		background: transparent;
		color: var(--text-secondary);
	}

	.tool .material-symbols-outlined {
		font-size: 1.15rem;
	}

	.color {
		position: relative;
	}

	.color input {
		position: absolute;
		inset: 0;
		opacity: 0;
		cursor: pointer;
	}

	.color input::-webkit-color-swatch-wrapper,
	.color input::-webkit-color-swatch {
		opacity: 0;
	}

	.highlight-control {
		display: inline-flex;
		align-items: center;
		height: 2rem;
		border-radius: 0.4rem;
		overflow: hidden;
		flex-shrink: 0;
	}

	.highlight-control:hover {
		background: rgba(150, 89, 255, 0.1);
	}

	.highlight-color {
		position: relative;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 2rem;
		height: 2rem;
		color: var(--text-secondary);
		cursor: pointer;
	}

	.highlight-control:hover .highlight-color {
		color: var(--symbol-color);
	}

	.highlight-color .material-symbols-outlined {
		font-size: 1.15rem;
		pointer-events: none;
	}

	.highlight-color input {
		position: absolute;
		inset: 0;
		opacity: 0;
		cursor: pointer;
	}

	.highlight-color input::-webkit-color-swatch-wrapper,
	.highlight-color input::-webkit-color-swatch {
		opacity: 0;
	}

	.highlight-clear {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 1.5rem;
		height: 2rem;
		padding: 0;
		border: none;
		border-left: 1px solid var(--border-color);
		background: transparent;
		cursor: pointer;
		flex-shrink: 0;
	}

	.highlight-clear:hover {
		background: rgba(150, 89, 255, 0.08);
	}

	.swatch-transparent {
		display: block;
		width: 0.85rem;
		height: 0.85rem;
		border-radius: 0.15rem;
		border: 1px solid var(--border-color);
		background-color: #fff;
		background-image:
			linear-gradient(45deg, #cbd5e1 25%, transparent 25%),
			linear-gradient(-45deg, #cbd5e1 25%, transparent 25%),
			linear-gradient(45deg, transparent 75%, #cbd5e1 75%),
			linear-gradient(-45deg, transparent 75%, #cbd5e1 75%);
		background-size: 0.42rem 0.42rem;
		background-position:
			0 0,
			0 0.21rem,
			0.21rem -0.21rem,
			-0.21rem 0;
	}

	.size {
		gap: 0.15rem;
	}

	.size select {
		border: none;
		background: transparent;
		color: var(--text-secondary);
		font-size: 0.75rem;
		font-weight: 600;
		cursor: pointer;
		max-width: 5.5rem;
		padding: 0;
		outline: none;
	}

	.size:hover select,
	.size:focus-within select {
		color: var(--symbol-color);
	}
</style>
