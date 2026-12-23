<script lang="ts">
	import type { Editor } from '@tiptap/core';
	import { newToast } from '$lib/stores/toast';
	import { onMount } from 'svelte';
	import { getActiveSceneAttrs } from '$lib/editor/active-scene';
	import { readImageDragData, setThemeDragData, clearSidebarDragState } from '$lib/editor/drag';
	import { openColorPicker } from '$lib/editor/color-input';
	import { resolveImageSrc } from '$lib/editor/default-images';
	import {
		BODY_PADDING_PRESETS,
		BODY_RADIUS_PRESETS,
		SCENE_MARGIN_PRESETS
	} from '$lib/editor/document-scene-layout';
	import { FONT_SIZE_PRESETS } from '$lib/editor/extensions/font-size';
	import { applyThemeSnapshotAtPos, themePreviewStyle } from '$lib/editor/theme-snapshot';
	import {
		FONT_PRESETS,
		LETTER_SPACING_PRESETS,
		LINE_HEIGHT_PRESETS,
		TEXT_ALIGN_PRESETS
	} from '$lib/editor/text-style-presets';
	import {
		DEFAULT_BODY_BG,
		DEFAULT_PAGE_BG,
		FILTER_PRESETS,
		type PageBackground,
		type ThemeStyles,
		type ThemeTextStyle
	} from '$lib/editor/types';
	import type { EditorThemeDTO } from '$lib/server/model/theme';
	import type { ImageDTO } from '$lib/server/model/image';
	import MediaImageStrip from './MediaImageStrip.svelte';

	let {
		editor,
		images,
		hasMore,
		onLoadMore,
		embedded = false
	}: {
		editor: Editor | null;
		images: ImageDTO[];
		hasMore: boolean;
		onLoadMore: () => Promise<void>;
		embedded?: boolean;
	} = $props();

	let themes = $state<EditorThemeDTO[]>([]);
	let tick = $state(0);
	let editingId = $state<string | null>(null);
	let editName = $state('');
	let editStyles = $state<ThemeStyles>({});
	let pendingEditThemeId = $state<string | null>(null);
	let pageBgDropActive = $state(false);

	onMount(() => {
		void loadThemes();
		const onThemesChanged = () => void loadThemes();
		const onEditTheme = (event: Event) => {
			const themeId = (event as CustomEvent<{ themeId?: string }>).detail?.themeId;
			if (!themeId) return;
			const theme = themes.find((item) => item.themeId === themeId);
			if (theme) startEdit(theme);
			else pendingEditThemeId = themeId;
		};
		window.addEventListener('scart-themes-changed', onThemesChanged);
		window.addEventListener('scart-edit-theme', onEditTheme);
		return () => {
			window.removeEventListener('scart-themes-changed', onThemesChanged);
			window.removeEventListener('scart-edit-theme', onEditTheme);
		};
	});

	$effect(() => {
		if (!editor) return;
		const bump = () => {
			tick += 1;
		};
		editor.on('selectionUpdate', bump);
		editor.on('update', bump);
		return () => {
			editor.off('selectionUpdate', bump);
			editor.off('update', bump);
		};
	});

	$effect(() => {
		if (!pendingEditThemeId || themes.length === 0) return;
		const theme = themes.find((item) => item.themeId === pendingEditThemeId);
		if (!theme) return;
		startEdit(theme);
		pendingEditThemeId = null;
	});

	const activeThemeId = $derived.by(() => {
		void tick;
		return getActiveSceneAttrs(editor)?.themeId ?? null;
	});

	const editingTheme = $derived.by(() =>
		editingId ? (themes.find((theme) => theme.themeId === editingId) ?? null) : null
	);

	const textStyle = $derived.by((): ThemeTextStyle => editStyles.textStyle ?? {});

	const pageBg = $derived(editStyles.pageBg ?? DEFAULT_PAGE_BG);

	function cloneStyles(styles: ThemeStyles): ThemeStyles {
		return JSON.parse(JSON.stringify(styles)) as ThemeStyles;
	}

	function sanitizeThemeStyles(styles: ThemeStyles): ThemeStyles {
		const next = cloneStyles(styles);
		delete next.headingColor;
		delete next.accentColor;
		return next;
	}

	function fontSelectValue(fontFamily?: string): string {
		if (!fontFamily) return '';
		const preset = FONT_PRESETS.find((item) => item.value === fontFamily);
		return preset ? (preset.value ?? '') : '__custom__';
	}

	async function loadThemes() {
		const res = await fetch('/api/editor/themes');
		if (res.ok) themes = await res.json();
	}

	function startEdit(theme: EditorThemeDTO, event?: MouseEvent) {
		event?.preventDefault();
		event?.stopPropagation();
		editingId = theme.themeId;
		editName = theme.name;
		editStyles = sanitizeThemeStyles(theme.styles ?? {});
	}

	function cancelEdit() {
		editingId = null;
		editName = '';
		editStyles = {};
	}

	function patchStyles(patch: Partial<ThemeStyles>) {
		editStyles = { ...editStyles, ...patch };
	}

	function patchTextStyle(patch: Partial<ThemeTextStyle>) {
		editStyles = { ...editStyles, textStyle: { ...textStyle, ...patch } };
	}

	function patchPageBg(patch: Partial<PageBackground>) {
		patchStyles({ pageBg: { ...(editStyles.pageBg ?? DEFAULT_PAGE_BG), ...patch } });
	}

	function selectPageImage(imageId: string) {
		patchPageBg({ type: 'image', imageId });
	}

	function onPageBgDrop(event: DragEvent) {
		event.preventDefault();
		event.stopPropagation();
		pageBgDropActive = false;
		const image = readImageDragData(event);
		if (!image) return;
		patchPageBg({ type: 'image', imageId: image.imageId });
	}

	function onPageBgDragOver(event: DragEvent) {
		event.preventDefault();
		event.stopPropagation();
		pageBgDropActive = true;
	}

	function onFontSelect(event: Event) {
		const value = (event.currentTarget as HTMLSelectElement).value;
		if (value === '__custom__') return;
		patchStyles({ fontFamily: value || undefined });
		patchTextStyle({ fontFamily: value || null });
	}

	async function saveEdit() {
		if (!editingId) return;
		const trimmed = editName.trim();
		if (!trimmed) {
			newToast('warning', '테마 이름을 입력하세요.');
			return;
		}
		const res = await fetch(`/api/editor/themes/${editingId}`, {
			method: 'PUT',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ name: trimmed, styles: sanitizeThemeStyles(editStyles) })
		});
		if (!res.ok) {
			newToast('error', '테마 저장에 실패했습니다.');
			return;
		}
		await loadThemes();
		window.dispatchEvent(new CustomEvent('scart-themes-changed'));
		newToast('success', `"${trimmed}" 테마를 저장했습니다.`);
		cancelEdit();
	}

	async function removeTheme(id: string, event: MouseEvent) {
		event.preventDefault();
		event.stopPropagation();
		if (!confirm('이 테마를 삭제할까요?')) return;
		const res = await fetch(`/api/editor/themes/${id}`, { method: 'DELETE' });
		if (res.ok) {
			if (editingId === id) cancelEdit();
			await loadThemes();
			window.dispatchEvent(new CustomEvent('scart-themes-changed'));
			newToast('success', '테마를 삭제했습니다.');
		}
	}

	function applyTheme(theme: EditorThemeDTO) {
		if (!editor || editingId) return;
		const selectionFrom = editor.state.selection.$from;
		for (let depth = selectionFrom.depth; depth > 0; depth -= 1) {
			if (selectionFrom.node(depth).type.name !== 'scene') continue;
			applyThemeSnapshotAtPos(editor.view, selectionFrom.before(depth), theme);
			return;
		}
		newToast('error', '적용할 구간 안에 커서를 두세요.');
	}

	function preview(theme: EditorThemeDTO) {
		return themePreviewStyle(theme);
	}
</script>

<aside class="panel" class:panel--embedded={embedded}>
	{#if !embedded}<h3>테마</h3>{/if}
	<p class="hint">
		구간 본문 오른쪽 위 <strong>테마로 저장</strong>으로 현재 구간 스타일을 저장하세요. 타일을 구간에 드래그하거나
		클릭해 적용할 수 있습니다.
	</p>

	{#if editingTheme}
		<section class="edit-form">
			<div class="edit-form__head">
				<h4>테마 편집</h4>
				<button type="button" class="link-btn" onclick={cancelEdit}>닫기</button>
			</div>

			<label class="field">
				<span>이름</span>
				<input class="input is-sm" type="text" bind:value={editName} />
			</label>

			<div class="field">
				<span>타이포</span>
				<label>
					폰트
					<select
						class="select is-sm"
						value={fontSelectValue(editStyles.fontFamily ?? textStyle.fontFamily ?? undefined)}
						onchange={onFontSelect}
					>
						{#each FONT_PRESETS as preset}
							<option value={preset.value ?? ''}>{preset.label}</option>
						{/each}
						{#if fontSelectValue(editStyles.fontFamily ?? textStyle.fontFamily ?? undefined) === '__custom__'}
							<option value="__custom__">사용자 지정</option>
						{/if}
					</select>
				</label>
				<label>
					글자 색
					<input
						type="color"
						value={editStyles.textColor ?? textStyle.color ?? '#1f2937'}
						oninput={(e) => {
							patchStyles({ textColor: e.currentTarget.value });
							patchTextStyle({ color: e.currentTarget.value });
						}}
					/>
				</label>
				<label>
					문단 간격
					<input
						class="input is-sm"
						type="text"
						value={editStyles.paragraphSpacing ?? '0.65rem'}
						oninput={(e) => patchStyles({ paragraphSpacing: e.currentTarget.value })}
					/>
				</label>
			</div>

			<div class="field">
				<span>텍스트</span>
				<label>
					자간
					<select
						class="select is-sm"
						value={textStyle.letterSpacing ?? ''}
						onchange={(e) => patchTextStyle({ letterSpacing: e.currentTarget.value || null })}
					>
						{#each LETTER_SPACING_PRESETS as preset}
							<option value={preset.value ?? ''}>{preset.label}</option>
						{/each}
					</select>
				</label>
				<label>
					행간
					<select
						class="select is-sm"
						value={textStyle.lineHeight ?? ''}
						onchange={(e) => patchTextStyle({ lineHeight: e.currentTarget.value || null })}
					>
						{#each LINE_HEIGHT_PRESETS as preset}
							<option value={preset.value ?? ''}>{preset.label}</option>
						{/each}
					</select>
				</label>
				<label>
					글자 크기
					<select
						class="select is-sm"
						value={textStyle.fontSize ?? ''}
						onchange={(e) => patchTextStyle({ fontSize: e.currentTarget.value || null })}
					>
						<option value="">기본</option>
						{#each FONT_SIZE_PRESETS as preset}
							<option value={preset.value}>{preset.label}</option>
						{/each}
					</select>
				</label>
				<label>
					정렬
					<select
						class="select is-sm"
						value={textStyle.textAlign ?? ''}
						onchange={(e) =>
							patchTextStyle({
								textAlign: (e.currentTarget.value || null) as ThemeTextStyle['textAlign']
							})}
					>
						{#each TEXT_ALIGN_PRESETS as preset}
							<option value={preset.value ?? ''}>{preset.label}</option>
						{/each}
					</select>
				</label>
			</div>

			<div class="field">
				<span>페이지 배경</span>
				<div class="row">
					<button
						type="button"
						class="chip"
						class:active={pageBg.type === 'color'}
						onclick={() => patchPageBg({ type: 'color' })}
					>
						단색
					</button>
					<button
						type="button"
						class="chip"
						class:active={pageBg.type === 'image'}
						onclick={() => patchPageBg({ type: 'image' })}
					>
						이미지
					</button>
				</div>
				{#if pageBg.type === 'color'}
					<label>
						색상
						<input
							type="color"
							value={pageBg.color ?? DEFAULT_PAGE_BG.color ?? '#f8f6f2'}
							onmousedown={openColorPicker}
							oninput={(e) => patchPageBg({ color: e.currentTarget.value })}
						/>
					</label>
				{:else}
					<div
						class="drop"
						role="region"
						aria-label="배경 이미지 놓기"
						class:active={pageBgDropActive}
						ondragover={onPageBgDragOver}
						ondragleave={() => (pageBgDropActive = false)}
						ondrop={onPageBgDrop}
					>
						{#if pageBg.imageId}
							<img src={resolveImageSrc(pageBg.imageId) ?? ''} alt="" />
						{:else}
							이미지를 여기로 드래그하세요
						{/if}
					</div>
					<MediaImageStrip
						{images}
						{hasMore}
						{onLoadMore}
						selectedImageId={pageBg.imageId ?? null}
						onSelect={selectPageImage}
					/>
				{/if}
				<label>
					필터
					<select
						class="select is-sm"
						value={pageBg.filter ?? 'none'}
						onchange={(e) => patchPageBg({ filter: e.currentTarget.value })}
					>
						{#each FILTER_PRESETS as preset}
							<option value={preset.value}>{preset.label}</option>
						{/each}
					</select>
				</label>
			</div>

			<div class="field">
				<span>본문 배경</span>
				<label>
					색상
					<input
						type="color"
						value={editStyles.bodyBg?.color ?? DEFAULT_BODY_BG.color ?? '#ffffff'}
						oninput={(e) =>
							patchStyles({
								bodyBg: { ...(editStyles.bodyBg ?? DEFAULT_BODY_BG), color: e.currentTarget.value }
							})}
					/>
				</label>
				<label>
					투명도 {Math.round((editStyles.bodyBg?.opacity ?? DEFAULT_BODY_BG.opacity ?? 1) * 100)}%
					<input
						type="range"
						min="0"
						max="1"
						step="0.05"
						value={editStyles.bodyBg?.opacity ?? DEFAULT_BODY_BG.opacity ?? 1}
						oninput={(e) =>
							patchStyles({
								bodyBg: {
									...(editStyles.bodyBg ?? DEFAULT_BODY_BG),
									opacity: Number(e.currentTarget.value)
								}
							})}
					/>
				</label>
			</div>

			<div class="field">
				<span>구간 레이아웃</span>
				<label>
					구간 여백
					<select
						class="select is-sm"
						value={editStyles.sceneLayout?.sceneMargin ?? ''}
						onchange={(e) =>
							patchStyles({
								sceneLayout: {
									...(editStyles.sceneLayout ?? {}),
									sceneMargin: e.currentTarget.value || null
								}
							})}
					>
						{#each SCENE_MARGIN_PRESETS as preset}
							<option value={preset.value ?? ''}>{preset.label}</option>
						{/each}
					</select>
				</label>
				<label>
					본문 패딩
					<select
						class="select is-sm"
						value={editStyles.sceneLayout?.bodyPadding ?? ''}
						onchange={(e) =>
							patchStyles({
								sceneLayout: {
									...(editStyles.sceneLayout ?? {}),
									bodyPadding: e.currentTarget.value || null
								}
							})}
					>
						{#each BODY_PADDING_PRESETS as preset}
							<option value={preset.value ?? ''}>{preset.label}</option>
						{/each}
					</select>
				</label>
				<label>
					본문 모서리
					<select
						class="select is-sm"
						value={editStyles.sceneLayout?.bodyRadius ?? ''}
						onchange={(e) =>
							patchStyles({
								sceneLayout: {
									...(editStyles.sceneLayout ?? {}),
									bodyRadius: e.currentTarget.value || null
								}
							})}
					>
						{#each BODY_RADIUS_PRESETS as preset}
							<option value={preset.value ?? ''}>{preset.label}</option>
						{/each}
					</select>
				</label>
			</div>

			<div class="edit-form__actions">
				<button type="button" class="btn btn--primary" onclick={() => void saveEdit()}>저장</button>
				<button type="button" class="btn" onclick={cancelEdit}>취소</button>
			</div>
		</section>
	{/if}

	{#if themes.length === 0}
		<p class="empty">저장된 테마가 없습니다.</p>
	{:else}
		<div class="theme-grid">
			{#each themes as theme (theme.themeId)}
				{@const p = preview(theme)}
				<div
					class="theme-tile"
					class:theme-tile--active={activeThemeId === theme.themeId}
					class:theme-tile--editing={editingId === theme.themeId}
					role="button"
					tabindex="0"
					title={theme.name}
					draggable={editingId ? 'false' : 'true'}
					ondragstart={(e) => setThemeDragData(e, { themeId: theme.themeId, name: theme.name })}
					ondragend={clearSidebarDragState}
					ondblclick={() => applyTheme(theme)}
					onclick={() => applyTheme(theme)}
					onkeydown={(e) => {
						if (e.key === 'Enter' || e.key === ' ') {
							e.preventDefault();
							applyTheme(theme);
						}
					}}
					style:background={p.background}
					style:background-image={p.backgroundImage ? p.backgroundImage : undefined}
					style:background-size={p.backgroundImage ? 'cover' : undefined}
					style:background-position={p.backgroundImage ? 'center' : undefined}
				>
					<div class="theme-tile__overlay"></div>
					<span class="theme-tile__glyph" style:color={p.color} style:font-family={p.fontFamily}>A</span>
					<span class="theme-tile__name">{theme.name}</span>
					<button
						type="button"
						class="theme-tile__edit"
						aria-label="테마 편집"
						onclick={(e) => startEdit(theme, e)}
					>
						<span class="material-symbols-outlined" aria-hidden="true">edit</span>
					</button>
					<button
						type="button"
						class="theme-tile__del"
						aria-label="테마 삭제"
						onclick={(e) => removeTheme(theme.themeId, e)}>×</button
					>
				</div>
			{/each}
		</div>
	{/if}
</aside>

<style>
	.panel {
		padding: 0.85rem;
		border-bottom: 1px solid var(--border-color);
	}

	.panel--embedded {
		padding: 0 0.125rem 1.25rem;
		border-bottom: none;
		overflow-y: auto;
		overflow-x: hidden;
		flex: 1;
		min-height: 0;
		min-width: 0;
		width: 100%;
		box-sizing: border-box;
	}

	h3,
	h4 {
		margin: 0 0 0.75rem;
		font-size: 0.85rem;
	}

	h4 {
		margin: 0;
		font-size: 0.8125rem;
	}

	.hint {
		margin: 0 0 0.75rem;
		font-size: 0.6875rem;
		line-height: 1.45;
		color: var(--text-muted);
	}

	.hint strong {
		font-weight: 700;
		color: var(--text-secondary);
	}

	.empty {
		margin: 0;
		font-size: 0.75rem;
		color: var(--text-muted);
	}

	.edit-form {
		margin-bottom: 0.85rem;
		padding: 0.65rem;
		border: 1px solid rgba(150, 89, 255, 0.22);
		border-radius: 0.5rem;
		background: rgba(150, 89, 255, 0.04);
	}

	.edit-form__head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 0.65rem;
	}

	.link-btn {
		border: none;
		background: none;
		padding: 0;
		font-size: 0.6875rem;
		font-weight: 600;
		color: var(--text-muted);
		cursor: pointer;
	}

	.link-btn:hover {
		color: var(--symbol-color);
	}

	.field {
		margin-bottom: 0.75rem;
	}

	.field span {
		display: block;
		font-size: 0.6875rem;
		font-weight: 700;
		color: var(--text-secondary);
		margin-bottom: 0.35rem;
	}

	.field label {
		display: block;
		font-size: 0.6875rem;
		color: var(--text-muted);
		margin-bottom: 0.35rem;
	}

	.field input[type='text'],
	.field :global(.input.is-sm) {
		width: 100%;
		box-sizing: border-box;
		margin-top: 0.25rem;
		font-size: 0.75rem;
	}

	.edit-form :global(.select.is-sm) {
		display: block;
		width: 100%;
		box-sizing: border-box;
		margin-top: 0.25rem;
		padding: 0.38rem 1.65rem 0.38rem 0.55rem;
		border: 1px solid var(--border-color);
		border-radius: 0.35rem;
		background-color: var(--bg-primary);
		color: var(--text-primary);
		font-size: 0.75rem;
		line-height: 1.35;
		cursor: pointer;
		appearance: none;
		background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
		background-repeat: no-repeat;
		background-position: right 0.45rem center;
		background-size: 0.75rem;
		transition: border-color 120ms ease, box-shadow 120ms ease;
	}

	.edit-form :global(.select.is-sm:focus-visible) {
		outline: none;
		border-color: rgba(150, 89, 255, 0.45);
		box-shadow: 0 0 0 2px rgba(150, 89, 255, 0.12);
	}

	.edit-form :global(.input.is-sm) {
		padding: 0.38rem 0.55rem;
		border: 1px solid var(--border-color);
		border-radius: 0.35rem;
		background-color: var(--bg-primary);
		color: var(--text-primary);
		transition: border-color 120ms ease, box-shadow 120ms ease;
	}

	.edit-form :global(.input.is-sm:focus-visible) {
		outline: none;
		border-color: rgba(150, 89, 255, 0.45);
		box-shadow: 0 0 0 2px rgba(150, 89, 255, 0.12);
	}

	.field input[type='color'] {
		width: 100%;
		height: 1.75rem;
		margin-top: 0.2rem;
		padding: 0;
		border: 1px solid var(--border-color);
		border-radius: 0.25rem;
	}

	.field input[type='range'] {
		width: 100%;
		margin-top: 0.2rem;
	}

	.row {
		display: flex;
		gap: 0.35rem;
		margin-bottom: 0.35rem;
	}

	.chip {
		border: 1px solid var(--border-color);
		background: #fff;
		border-radius: 999px;
		padding: 0.2rem 0.55rem;
		font-size: 0.6875rem;
		cursor: pointer;
	}

	.chip.active {
		border-color: var(--symbol-color);
		color: var(--symbol-color);
	}

	.drop {
		min-height: 4.5rem;
		border: 1px dashed var(--border-color);
		border-radius: 0.5rem;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 0.5rem;
		margin-bottom: 0.35rem;
		font-size: 0.6875rem;
		color: var(--text-muted);
		text-align: center;
		overflow: hidden;
	}

	.drop.active {
		border-color: var(--symbol-color);
		background: rgba(150, 89, 255, 0.06);
	}

	.drop img {
		width: 100%;
		height: 4.5rem;
		object-fit: cover;
		border-radius: 0.35rem;
	}

	.edit-form__actions {
		display: flex;
		gap: 0.35rem;
		margin-top: 0.25rem;
	}

	.btn {
		flex: 1;
		border: 1px solid var(--border-color);
		border-radius: 0.35rem;
		background: #fff;
		padding: 0.35rem 0.5rem;
		font-size: 0.75rem;
		font-weight: 600;
		cursor: pointer;
	}

	.btn--primary {
		border-color: rgba(150, 89, 255, 0.35);
		background: rgba(150, 89, 255, 0.1);
		color: var(--symbol-color);
	}

	.theme-grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.45rem;
	}

	.theme-tile {
		position: relative;
		aspect-ratio: 1;
		border-radius: 0.5rem;
		overflow: hidden;
		cursor: grab;
		border: 1px solid var(--border-color);
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		transition: box-shadow 120ms ease, border-color 120ms ease;
	}

	.theme-tile:hover {
		border-color: rgba(150, 89, 255, 0.35);
		box-shadow: 0 4px 14px rgba(150, 89, 255, 0.12);
	}

	.theme-tile--active {
		border-color: var(--symbol-color);
		box-shadow: 0 0 0 2px rgba(150, 89, 255, 0.2);
	}

	.theme-tile--editing {
		border-color: var(--symbol-color);
		box-shadow: 0 0 0 2px rgba(150, 89, 255, 0.35);
	}

	.theme-tile__overlay {
		position: absolute;
		inset: 0;
		background: linear-gradient(180deg, rgba(255, 255, 255, 0.08) 0%, rgba(15, 23, 42, 0.18) 100%);
		pointer-events: none;
	}

	.theme-tile__glyph {
		position: relative;
		z-index: 1;
		font-size: 2rem;
		font-weight: 700;
		line-height: 1;
		text-shadow: 0 1px 6px rgba(0, 0, 0, 0.25);
	}

	.theme-tile__name {
		position: absolute;
		left: 0.35rem;
		right: 0.35rem;
		bottom: 0.3rem;
		z-index: 1;
		font-size: 0.625rem;
		font-weight: 700;
		color: #fff;
		text-shadow: 0 1px 4px rgba(0, 0, 0, 0.55);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.theme-tile__edit,
	.theme-tile__del {
		position: absolute;
		top: 0.2rem;
		z-index: 2;
		width: 1.25rem;
		height: 1.25rem;
		border: none;
		border-radius: 50%;
		background: rgba(0, 0, 0, 0.55);
		color: #fff;
		cursor: pointer;
		line-height: 1;
		opacity: 0;
		transition: opacity 120ms ease;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		padding: 0;
	}

	.theme-tile__edit {
		left: 0.2rem;
	}

	.theme-tile__edit .material-symbols-outlined {
		font-size: 0.75rem;
	}

	.theme-tile__del {
		right: 0.2rem;
		font-size: 0.85rem;
	}

	.theme-tile:hover .theme-tile__edit,
	.theme-tile:hover .theme-tile__del,
	.theme-tile:focus-within .theme-tile__edit,
	.theme-tile:focus-within .theme-tile__del,
	.theme-tile--editing .theme-tile__edit {
		opacity: 1;
	}
</style>
