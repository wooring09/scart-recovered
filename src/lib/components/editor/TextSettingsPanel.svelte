<script lang="ts">
	import type { Editor } from '@tiptap/core';
	import { preserveScrollWhile } from '$lib/editor/color-input';
	import {
		BODY_PADDING_PRESETS,
		BODY_RADIUS_PRESETS,
		DEFAULT_DOCUMENT_SCENE_LAYOUT,
		SCENE_MARGIN_PRESETS,
		applyDocumentSceneLayoutVars,
		type DocumentSceneLayout,
		sceneLayoutFromDoc
	} from '$lib/editor/document-scene-layout';
	import {
		FONT_PRESETS,
		LETTER_SPACING_PRESETS,
		LINE_HEIGHT_PRESETS,
		TEXT_ALIGN_PRESETS,
		type DocumentTextStyle
	} from '$lib/editor/text-style-presets';
	import { newToast } from '$lib/stores/toast';

	let { editor, embedded = false }: { editor: Editor | null; embedded?: boolean } = $props();

	const defaultTextStyle: DocumentTextStyle = {
		fontFamily: null,
		letterSpacing: null,
		lineHeight: null,
		textAlign: null
	};

	let committedText = $state<DocumentTextStyle>({ ...defaultTextStyle });
	let layoutDraft = $state<DocumentSceneLayout>({ ...DEFAULT_DOCUMENT_SCENE_LAYOUT });
	let skipTextApplyConfirm = $state(false);
	let confirmOpen = $state(false);
	let dontShowAgain = $state(false);
	let pendingText: {
		key: keyof DocumentTextStyle;
		value: DocumentTextStyle[keyof DocumentTextStyle];
	} | null = $state(null);
	let confirmMode = $state<'field' | 'reset'>('field');

	$effect(() => {
		if (!editor) return;
		layoutDraft = sceneLayoutFromDoc(editor.getJSON());
	});

	function selectValue(event: Event): string | null {
		const value = (event.currentTarget as HTMLSelectElement).value;
		return value || null;
	}

	function applyTextStyle(next: DocumentTextStyle) {
		if (!editor) return;
		preserveScrollWhile(() => {
			editor!.chain().focus().applyDocumentTextStyle(next).run();
		});
		committedText = { ...next };
	}

	function resetTextStyle() {
		if (!editor) return;
		preserveScrollWhile(() => {
			editor!.chain().focus().clearDocumentTextStyle().run();
		});
		committedText = { ...defaultTextStyle };
		newToast('success', '텍스트 스타일을 초기화했습니다.');
	}

	function onTextFieldChange<K extends keyof DocumentTextStyle>(
		key: K,
		value: DocumentTextStyle[K],
		event: Event
	) {
		if (value === committedText[key]) return;

		const next = { ...committedText, [key]: value };

		const apply = () => {
			applyTextStyle(next);
		};

		const revert = () => {
			const select = event.currentTarget as HTMLSelectElement;
			select.value = committedText[key] ?? '';
		};

		if (skipTextApplyConfirm) {
			apply();
			return;
		}

		pendingText = { key, value };
		confirmMode = 'field';
		dontShowAgain = false;
		confirmOpen = true;

		// revert until confirmed
		revert();
	}

	function confirmTextApply() {
		if (dontShowAgain) skipTextApplyConfirm = true;
		if (confirmMode === 'reset') {
			resetTextStyle();
		} else if (pendingText) {
			const next = { ...committedText, [pendingText.key]: pendingText.value };
			applyTextStyle(next);
		}
		confirmOpen = false;
		pendingText = null;
		confirmMode = 'field';
	}

	function cancelTextApply() {
		confirmOpen = false;
		pendingText = null;
		confirmMode = 'field';
		dontShowAgain = false;
	}

	function applyLayoutField<K extends keyof DocumentSceneLayout>(
		key: K,
		value: DocumentSceneLayout[K]
	) {
		if (!editor) return;
		const next = { ...layoutDraft, [key]: value };
		layoutDraft = next;
		preserveScrollWhile(() => {
			editor!.chain().setDocumentSceneLayout({ [key]: value }).run();
			const dom = editor!.view?.dom;
			if (dom) applyDocumentSceneLayoutVars(dom, next);
		});
	}

	function clearLayout() {
		if (!editor) return;
		preserveScrollWhile(() => {
			editor!.chain().resetDocumentSceneLayout().run();
			const dom = editor!.view?.dom;
			if (dom) applyDocumentSceneLayoutVars(dom, DEFAULT_DOCUMENT_SCENE_LAYOUT);
		});
		layoutDraft = { ...DEFAULT_DOCUMENT_SCENE_LAYOUT };
		newToast('success', '구간 레이아웃을 초기화했습니다.');
	}

	function clearTextStyle() {
		if (skipTextApplyConfirm) {
			resetTextStyle();
			return;
		}
		confirmMode = 'reset';
		pendingText = null;
		dontShowAgain = false;
		confirmOpen = true;
	}

	function fieldLabel(key: keyof DocumentTextStyle): string {
		switch (key) {
			case 'fontFamily':
				return '폰트';
			case 'letterSpacing':
				return '자간';
			case 'lineHeight':
				return '행간';
			case 'textAlign':
				return '정렬';
			default:
				return '텍스트';
		}
	}
</script>

<aside class="panel" class:panel--embedded={embedded}>
	{#if !embedded}<h3>텍스트</h3>{/if}
	<p class="hint hint--top">
		텍스트를 드래그해 선택한 뒤 상단 툴바로 부분 스타일을 적용할 수 있습니다. 아래 폰트·자간·행간·정렬은
		전체 본문에 적용됩니다.
	</p>

	<div class="field">
		<label>
			폰트
			<select
				class="input"
				value={committedText.fontFamily ?? ''}
				onchange={(e) =>
					onTextFieldChange('fontFamily', selectValue(e), e)}
			>
				{#each FONT_PRESETS as preset (preset.label)}
					<option value={preset.value ?? ''}>{preset.label}</option>
				{/each}
			</select>
		</label>
	</div>

	<div class="field">
		<label>
			자간
			<select
				class="input"
				value={committedText.letterSpacing ?? ''}
				onchange={(e) =>
					onTextFieldChange('letterSpacing', selectValue(e), e)}
			>
				{#each LETTER_SPACING_PRESETS as preset (preset.label)}
					<option value={preset.value ?? ''}>{preset.label}</option>
				{/each}
			</select>
		</label>
	</div>

	<div class="field">
		<label>
			행간
			<select
				class="input"
				value={committedText.lineHeight ?? ''}
				onchange={(e) => onTextFieldChange('lineHeight', selectValue(e), e)}
			>
				{#each LINE_HEIGHT_PRESETS as preset (preset.label)}
					<option value={preset.value ?? ''}>{preset.label}</option>
				{/each}
			</select>
		</label>
	</div>

	<div class="field">
		<label>
			정렬
			<select
				class="input"
				value={committedText.textAlign ?? ''}
				onchange={(e) =>
					onTextFieldChange(
						'textAlign',
						(selectValue(e) as DocumentTextStyle['textAlign']) ?? null,
						e
					)}
			>
				{#each TEXT_ALIGN_PRESETS as preset (preset.label)}
					<option value={preset.value ?? ''}>{preset.label}</option>
				{/each}
			</select>
		</label>
	</div>

	<button type="button" class="ghost-btn ghost-btn--inline" onclick={clearTextStyle}>텍스트 스타일 초기화</button>

	<div class="section-label">구간 레이아웃</div>
	<p class="hint">구간 레이아웃은 변경 즉시 전체에 적용됩니다.</p>

	<div class="field">
		<label>
			구간 간격 (margin)
			<select
				class="input"
				value={layoutDraft.sceneMargin ?? ''}
				onchange={(e) => applyLayoutField('sceneMargin', selectValue(e))}
			>
				{#each SCENE_MARGIN_PRESETS as preset (preset.label)}
					<option value={preset.value ?? ''}>{preset.label}</option>
				{/each}
			</select>
		</label>
	</div>

	<div class="field">
		<label>
			여백 (padding)
			<select
				class="input"
				value={layoutDraft.bodyPadding ?? ''}
				onchange={(e) => applyLayoutField('bodyPadding', selectValue(e))}
			>
				{#each BODY_PADDING_PRESETS as preset (preset.label)}
					<option value={preset.value ?? ''}>{preset.label}</option>
				{/each}
			</select>
		</label>
	</div>

	<div class="field">
		<label>
			모서리 (border-radius)
			<select
				class="input"
				value={layoutDraft.bodyRadius ?? ''}
				onchange={(e) => applyLayoutField('bodyRadius', selectValue(e))}
			>
				{#each BODY_RADIUS_PRESETS as preset (preset.label)}
					<option value={preset.value ?? ''}>{preset.label}</option>
				{/each}
			</select>
		</label>
	</div>

	<button type="button" class="ghost-btn ghost-btn--inline" onclick={clearLayout}>구간 레이아웃 초기화</button>
</aside>

{#if confirmOpen}
	<div class="text-confirm-backdrop" role="presentation" onclick={cancelTextApply}>
		<div
			class="text-confirm-dialog"
			role="alertdialog"
			aria-labelledby="text-apply-title"
			aria-describedby="text-apply-desc"
			onclick={(e) => e.stopPropagation()}
		>
			<h4 id="text-apply-title">전체 본문 스타일 변경</h4>
			<p id="text-apply-desc">
				{#if confirmMode === 'reset'}
					문서 전체 본문의 텍스트 스타일이 초기화됩니다. 계속할까요?
				{:else if pendingText}
					<strong>{fieldLabel(pendingText.key)}</strong> 설정이 문서 전체 본문에 적용됩니다. 계속할까요?
				{:else}
					문서 전체 본문의 텍스트 스타일이 변경됩니다. 계속할까요?
				{/if}
			</p>
			<label class="text-confirm-check">
				<input class="text-confirm-check__input" type="checkbox" bind:checked={dontShowAgain} />
				<span class="text-confirm-check__label">다시 보지 않기</span>
			</label>
			<div class="text-confirm-actions">
				<button type="button" class="text-confirm-btn" onclick={cancelTextApply}>취소</button>
				<button type="button" class="text-confirm-btn text-confirm-btn--primary" onclick={confirmTextApply}>
					확인
				</button>
			</div>
		</div>
	</div>
{/if}

<style>
	.panel {
		padding: 0.85rem;
		border-bottom: 1px solid var(--border-color);
	}

	.panel--embedded {
		padding: 0 0.125rem 1.25rem;
		border-bottom: none;
		flex: 1;
		min-height: 0;
		min-width: 0;
		width: 100%;
		box-sizing: border-box;
	}

	h3 {
		margin: 0 0 0.75rem;
		font-size: 0.85rem;
	}

	.section-label {
		margin: 0.85rem 0 0.35rem;
		font-size: 0.75rem;
		font-weight: 700;
		color: var(--text-muted);
	}

	.field {
		margin-bottom: 0.65rem;
		min-width: 0;
	}

	label {
		display: block;
		font-size: 0.75rem;
		color: var(--text-muted);
		min-width: 0;
	}

	.input {
		box-sizing: border-box;
		max-width: 100%;
		width: 100%;
		margin-top: 0.25rem;
	}

	.ghost-btn {
		width: 100%;
		border: none;
		background: none;
		color: var(--text-muted);
		font-size: 0.75rem;
		font-weight: 600;
		cursor: pointer;
		padding: 0.35rem 0;
	}

	.ghost-btn--inline {
		width: auto;
		margin-bottom: 0.25rem;
	}

	.ghost-btn:hover {
		color: var(--text-primary);
	}

	.hint {
		margin: 0 0 0.65rem;
		font-size: 0.6875rem;
		line-height: 1.45;
		color: var(--text-muted);
	}

	.hint--top {
		margin: 0 0 0.75rem;
	}

	:global(.text-confirm-backdrop) {
		position: fixed;
		inset: 0;
		z-index: 200;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 1rem;
		background: rgba(15, 23, 42, 0.45);
	}

	:global(.text-confirm-dialog) {
		width: min(100%, 22rem);
		padding: 1rem 1rem 0.85rem;
		border-radius: 0.75rem;
		background: var(--bg-primary);
		border: 1px solid var(--border-color);
		box-shadow: 0 12px 40px rgba(0, 0, 0, 0.18);
		box-sizing: border-box;
	}

	:global(.text-confirm-dialog h4) {
		margin: 0 0 0.5rem;
		font-size: 0.9rem;
	}

	:global(.text-confirm-dialog p) {
		margin: 0 0 0.75rem;
		font-size: 0.8125rem;
		line-height: 1.5;
		color: var(--text-secondary);
	}

	:global(.text-confirm-check) {
		display: inline-flex !important;
		align-items: center;
		gap: 0.45rem;
		margin: 0 0 0.85rem;
		cursor: pointer;
		user-select: none;
		width: auto !important;
	}

	:global(.text-confirm-check__input) {
		width: 1rem !important;
		height: 1rem;
		min-width: 1rem;
		margin: 0;
		flex-shrink: 0;
		cursor: pointer;
		accent-color: var(--symbol-color);
	}

	:global(.text-confirm-check__label) {
		font-size: 0.8125rem;
		line-height: 1;
		color: var(--text-secondary);
		white-space: nowrap;
	}

	:global(.text-confirm-actions) {
		display: flex;
		justify-content: flex-end;
		gap: 0.4rem;
	}

	:global(.text-confirm-btn) {
		border: 1px solid var(--border-color);
		border-radius: 0.45rem;
		padding: 0.4rem 0.75rem;
		background: var(--bg-secondary);
		color: var(--text-secondary);
		font-size: 0.75rem;
		font-weight: 600;
		cursor: pointer;
	}

	:global(.text-confirm-btn--primary) {
		border-color: transparent;
		background: rgba(150, 89, 255, 0.12);
		color: var(--symbol-color);
	}
</style>
