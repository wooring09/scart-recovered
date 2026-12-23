<script lang="ts">
	import type { Editor } from '@tiptap/core';
	import {
		applySceneAttrsByIndex,
		getActiveSceneIndex,
		getSceneAttrsByIndex,
		getSceneCount
	} from '$lib/editor/active-scene';
	import { displayAudioName } from '$lib/editor/audio-utils';
	import { readAudioDragData, readImageDragData } from '$lib/editor/drag';
	import { sceneBgmFromDrag } from '$lib/editor/scene-bgm';
	import {
		FILTER_PRESETS,
		type BodyBackground,
		type PageBackground,
		type SceneBgm
	} from '$lib/editor/types';
	import { preserveScrollWhile, colorInputHandlers } from '$lib/editor/color-input';
	import { resolveImageSrc } from '$lib/editor/default-images';
	import type { ImageDTO } from '$lib/server/model/image';
	import type { AudioDTO } from '$lib/server/model/audio';
	import MediaImageStrip from './MediaImageStrip.svelte';
	import MediaAudioStrip from './MediaAudioStrip.svelte';

	let {
		editor,
		images,
		hasMore,
		onLoadMore,
		audios,
		audioHasMore,
		onLoadMoreAudios,
		embedded = false
	}: {
		editor: Editor | null;
		images: ImageDTO[];
		hasMore: boolean;
		onLoadMore: () => Promise<void>;
		audios: AudioDTO[];
		audioHasMore: boolean;
		onLoadMoreAudios: () => Promise<void>;
		embedded?: boolean;
	} = $props();

	let tick = $state(0);
	/** Last scene targeted in the sidebar; survives color-picker blur. */
	let pinnedSceneIndex = $state(0);
	let dropActive = $state(false);
	let bgmDropActive = $state(false);

	$effect(() => {
		const ed = editor;
		if (!ed) return;

		const onSelection = () => {
			const active = getActiveSceneIndex(ed);
			if (active != null) pinnedSceneIndex = active;
			tick += 1;
		};
		const onTransaction = () => {
			const count = getSceneCount(ed);
			if (count > 0 && pinnedSceneIndex >= count) pinnedSceneIndex = count - 1;
			tick += 1;
		};

		ed.on('selectionUpdate', onSelection);
		ed.on('transaction', onTransaction);
		// Intentionally no sync call here — writing state during $effect caused
		// effect_update_depth_exceeded and froze the editor UI.

		return () => {
			ed.off('selectionUpdate', onSelection);
			ed.off('transaction', onTransaction);
		};
	});

	const attrs = $derived.by(() => {
		void tick;
		const count = getSceneCount(editor);
		if (count === 0) return null;
		const index = Math.min(pinnedSceneIndex, count - 1);
		return getSceneAttrsByIndex(editor, index);
	});

	const pinnedLabel = $derived.by(() => {
		void tick;
		const count = getSceneCount(editor);
		if (count === 0) return null;
		return Math.min(pinnedSceneIndex, count - 1) + 1;
	});

	function setSceneAttrs(
		patch: Partial<{ pageBg: PageBackground; bodyBg: BodyBackground; sceneBgm: SceneBgm }>,
		skipHistory = false
	) {
		if (!editor || !attrs) return;
		const count = getSceneCount(editor);
		if (count === 0) return;
		const index = Math.min(pinnedSceneIndex, count - 1);
		preserveScrollWhile(() => {
			applySceneAttrsByIndex(editor!, index, patch, skipHistory);
		});
	}

	function updatePage(patch: Partial<PageBackground>, skipHistory = false) {
		if (!editor || !attrs) return;
		setSceneAttrs({ pageBg: { ...attrs.pageBg, ...patch } }, skipHistory);
	}

	function updateBody(patch: Partial<BodyBackground>, skipHistory = false) {
		if (!editor || !attrs) return;
		setSceneAttrs({ bodyBg: { ...attrs.bodyBg, ...patch } }, skipHistory);
	}

	function selectPageImage(imageId: string) {
		updatePage({ type: 'image', imageId });
	}

	function onDrop(event: DragEvent) {
		event.preventDefault();
		event.stopPropagation();
		dropActive = false;
		const image = readImageDragData(event);
		if (!image) return;
		updatePage({ type: 'image', imageId: image.imageId });
	}

	function onDragOver(event: DragEvent) {
		event.preventDefault();
		event.stopPropagation();
		dropActive = true;
	}

	function updateBgm(patch: Partial<SceneBgm>) {
		if (!editor || !attrs) return;
		setSceneAttrs({ sceneBgm: { ...attrs.sceneBgm, ...patch } });
	}

	function clearBgm() {
		updateBgm({ audioId: null, name: null });
	}

	function onBgmDrop(event: DragEvent) {
		event.preventDefault();
		event.stopPropagation();
		bgmDropActive = false;
		const audio = readAudioDragData(event);
		if (!audio) return;
		setSceneAttrs({ sceneBgm: sceneBgmFromDrag(audio) });
	}

	function onBgmDragOver(event: DragEvent) {
		event.preventDefault();
		event.stopPropagation();
		bgmDropActive = true;
	}

	function selectBgm(audio: AudioDTO) {
		setSceneAttrs({ sceneBgm: sceneBgmFromDrag(audio) });
	}
</script>

<aside class="panel" class:panel--embedded={embedded}>
	{#if !embedded}<h3>구간 배경</h3>{/if}
	{#if !attrs}
		<p class="hint">에디터 안에서 구간을 선택하세요.</p>
	{:else}
		{#if pinnedLabel != null}
			<p class="scene-pin">편집 중: 구간 {pinnedLabel}</p>
		{/if}
		<div class="field">
			<span>페이지 배경</span>
			<div class="row">
				<button
					type="button"
					class="chip"
					class:active={attrs.pageBg.type === 'color'}
					onclick={() => updatePage({ type: 'color' })}
				>
					단색
				</button>
				<button
					type="button"
					class="chip"
					class:active={attrs.pageBg.type === 'image'}
					onclick={() => updatePage({ type: 'image' })}
				>
					이미지
				</button>
			</div>
			{#if attrs.pageBg.type === 'color'}
				<input
					type="color"
					value={attrs.pageBg.color ?? '#f8f6f2'}
					{...colorInputHandlers((value, skipHistory) => updatePage({ color: value }, skipHistory))}
				/>
			{:else}
				<div
					class="drop"
					role="region"
					aria-label="배경 이미지 놓기"
					class:active={dropActive}
					ondragover={onDragOver}
					ondragleave={() => (dropActive = false)}
					ondrop={onDrop}
				>
					{#if attrs.pageBg.imageId}
						<img src={resolveImageSrc(attrs.pageBg.imageId) ?? ''} alt="" />
					{:else}
						이미지를 여기로 드래그하세요
					{/if}
				</div>
				<MediaImageStrip
					{images}
					{hasMore}
					{onLoadMore}
					selectedImageId={attrs.pageBg.imageId ?? null}
					onSelect={selectPageImage}
				/>
			{/if}
			<label>
				페이지 필터
				<select value={attrs.pageBg.filter ?? 'none'} onchange={(e) => updatePage({ filter: e.currentTarget.value })}>
					{#each FILTER_PRESETS as preset}
						<option value={preset.value}>{preset.label}</option>
					{/each}
				</select>
			</label>
		</div>

		<div class="field">
			<span>본문 배경</span>
			<input
				type="color"
				value={attrs.bodyBg.color ?? '#ffffff'}
				{...colorInputHandlers((value, skipHistory) => updateBody({ color: value }, skipHistory))}
			/>
			<label>
				투명도 {Math.round((attrs.bodyBg.opacity ?? 1) * 100)}%
				<input
					type="range"
					min="0"
					max="1"
					step="0.05"
					value={attrs.bodyBg.opacity ?? 1}
					oninput={(e) => updateBody({ opacity: Number(e.currentTarget.value) })}
				/>
			</label>
			<label>
				본문 필터
				<select value={attrs.bodyBg.filter ?? 'none'} onchange={(e) => updateBody({ filter: e.currentTarget.value })}>
					{#each FILTER_PRESETS as preset}
						<option value={preset.value}>{preset.label}</option>
					{/each}
				</select>
			</label>
		</div>

		<div class="field">
			<span>구간 배경음악</span>
			<p class="field-hint">클릭하거나 드래그해서 구간 배경음악을 설정하세요.</p>
			<div
				class="drop drop--audio"
				role="region"
				aria-label="배경음악 놓기"
				class:active={bgmDropActive}
				ondragover={onBgmDragOver}
				ondragleave={() => (bgmDropActive = false)}
				ondrop={onBgmDrop}
			>
				{#if attrs.sceneBgm.audioId}
					<div class="bgm-current">
						<span class="material-symbols-outlined" aria-hidden="true">music_note</span>
						<span>{displayAudioName(attrs.sceneBgm.name)}</span>
					</div>
				{:else}
					음악을 여기로 드래그하세요
				{/if}
			</div>
			{#if attrs.sceneBgm.audioId}
				<label>
					볼륨 {Math.round((attrs.sceneBgm.volume ?? 0.6) * 100)}%
					<input
						type="range"
						min="0"
						max="1"
						step="0.05"
						value={attrs.sceneBgm.volume ?? 0.6}
						oninput={(e) => updateBgm({ volume: Number(e.currentTarget.value) })}
					/>
				</label>
				<button type="button" class="chip" onclick={clearBgm}>배경음악 제거</button>
			{/if}
			<MediaAudioStrip
				{audios}
				hasMore={audioHasMore}
				onLoadMore={onLoadMoreAudios}
				selectedAudioId={attrs.sceneBgm.audioId}
				onSelect={selectBgm}
			/>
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

	h3 {
		margin: 0 0 0.75rem;
		font-size: 0.85rem;
	}

	.scene-pin {
		margin: 0 0 0.65rem;
		font-size: 0.75rem;
		font-weight: 600;
		color: var(--symbol-color);
	}

	.hint,
	.field span,
	label,
	.field-hint {
		display: block;
		font-size: 0.75rem;
		color: var(--text-muted);
		margin-bottom: 0.4rem;
	}

	.field-hint {
		margin-top: -0.2rem;
		font-size: 0.6875rem;
		line-height: 1.45;
	}

	.field {
		margin-bottom: 1rem;
	}

	.row {
		display: flex;
		gap: 0.35rem;
		margin-bottom: 0.5rem;
	}

	.chip {
		border: 1px solid var(--border-color);
		background: #fff;
		border-radius: 999px;
		padding: 0.25rem 0.65rem;
		font-size: 0.75rem;
		cursor: pointer;
	}

	.chip.active {
		border-color: var(--symbol-color);
		color: var(--symbol-color);
	}

	select,
	input[type='range'] {
		width: 100%;
		max-width: 100%;
		box-sizing: border-box;
		margin-top: 0.25rem;
	}

	.drop {
		min-height: 4.5rem;
		border: 1px dashed var(--border-color);
		border-radius: 0.5rem;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 0.5rem;
		font-size: 0.75rem;
		color: var(--text-muted);
		text-align: center;
		overflow: hidden;
	}

	.drop.active {
		border-color: var(--symbol-color);
		background: rgba(150, 89, 255, 0.06);
	}

	.drop--audio {
		min-height: 3.25rem;
	}

	.bgm-current {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		font-size: 0.8125rem;
		font-weight: 600;
		color: var(--text-secondary);
	}

	.bgm-current .material-symbols-outlined {
		font-size: 1.1rem;
		color: var(--symbol-color);
	}

	.drop img {
		width: 100%;
		height: 4.5rem;
		object-fit: cover;
		border-radius: 0.35rem;
	}
</style>
