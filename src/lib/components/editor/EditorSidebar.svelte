<script lang="ts">
	import InfiniteScroll from '$lib/components/InfiniteScroll.svelte';
	import { newToast } from '$lib/stores/toast';
	import { DEFAULT_MEDIA_IMAGES, isDefaultImageId, resolveImageSrc } from '$lib/editor/default-images';
	import { setAudioDragData, setImageDragData, clearSidebarDragState } from '$lib/editor/drag';
	import { uploadAudioFile, uploadImageFile } from '$lib/editor/media-upload';
	import { displayAudioName } from '$lib/editor/audio-utils';
	import type { AudioDTO } from '$lib/server/model/audio';
	import type { ImageDTO } from '$lib/server/model/image';
	import type { Visibility } from '$lib/server/model/novel';
	import type { Editor } from '@tiptap/core';
	import { onMount } from 'svelte';
	import SceneSettingsPanel from './SceneSettingsPanel.svelte';
	import ThemeManagerPanel from './ThemeManagerPanel.svelte';
	import TextSettingsPanel from './TextSettingsPanel.svelte';
	import NovelSettingsPanel from './NovelSettingsPanel.svelte';

	type PanelId = 'media' | 'scene' | 'theme' | 'text' | 'settings';

	let {
		editor,
		novelId,
		collapsed = $bindable(false),
		visibility = $bindable(),
		coverImage = $bindable(),
		onMetaChange
	}: {
		editor: Editor | null;
		novelId: string;
		collapsed?: boolean;
		visibility: Visibility;
		coverImage: string;
		onMetaChange?: () => void;
	} = $props();

	let activePanel = $state<PanelId>('settings');
	let images = $state<ImageDTO[]>([]);
	let nextCursor = $state<string | null>(null);
	let hasMore = $state(true);
	let audios = $state<AudioDTO[]>([]);
	let audioNextCursor = $state<string | null>(null);
	let audioHasMore = $state(true);
	let scrollEl: HTMLElement | undefined = $state();
	let loadingImages = false;
	let loadingAudios = false;

	function mergeImages(existing: ImageDTO[], incoming: ImageDTO[]): ImageDTO[] {
		const seen = new Set(existing.map((img) => img.imageId));
		const merged = [...existing];
		for (const img of incoming) {
			if (seen.has(img.imageId)) continue;
			seen.add(img.imageId);
			merged.push(img);
		}
		return merged;
	}

	function mergeAudios(existing: AudioDTO[], incoming: AudioDTO[]): AudioDTO[] {
		const seen = new Set(existing.map((item) => item.audioId));
		const merged = [...existing];
		for (const item of incoming) {
			if (seen.has(item.audioId)) continue;
			seen.add(item.audioId);
			merged.push(item);
		}
		return merged;
	}

	const panels = $derived.by((): { id: PanelId; icon: string; label: string }[] => [
		{ id: 'settings', icon: 'settings', label: '설정' },
		{ id: 'media', icon: 'perm_media', label: '미디어' },
		{ id: 'scene', icon: 'wallpaper', label: '배경' },
		{ id: 'text', icon: 'text_fields', label: '텍스트' },
		{ id: 'theme', icon: 'palette', label: '테마' }
	]);

	onMount(() => {
		void loadMore();
		void loadMoreAudios();

		const onMediaUploaded = (event: Event) => {
			const detail = (event as CustomEvent<{ type: string; payload: unknown }>).detail;
			if (detail?.type === 'image') {
				const payload = detail.payload as ImageDTO & { imageId: string; contentType: string };
				images = mergeImages(images, [
					{
						imageId: payload.imageId,
						ownerUsername: payload.ownerUsername ?? '',
						contentType: payload.contentType,
						storagePath: payload.storagePath ?? '',
						createdAt: payload.createdAt ?? new Date()
					}
				]);
			} else if (detail?.type === 'audio') {
				const payload = detail.payload as AudioDTO;
				audios = mergeAudios(audios, [payload]);
			}
		};

		window.addEventListener('scart-media-uploaded', onMediaUploaded);
		window.addEventListener('dragend', clearSidebarDragState);

		return () => {
			window.removeEventListener('scart-media-uploaded', onMediaUploaded);
			window.removeEventListener('dragend', clearSidebarDragState);
			clearSidebarDragState();
		};
	});

	function selectPanel(id: PanelId) {
		activePanel = id;
		if (collapsed) collapsed = false;
	}

	async function loadMore() {
		if (loadingImages || !hasMore) return;
		loadingImages = true;
		try {
			const params = new URLSearchParams({ limit: '24' });
			if (nextCursor) params.set('cursor', nextCursor);
			const res = await fetch(`/api/image?${params}`);
			if (!res.ok) return;
			const data = (await res.json()) as { images: ImageDTO[]; nextCursor: string | null };
			images = mergeImages(images, data.images);
			nextCursor = data.nextCursor;
			hasMore = Boolean(data.nextCursor);
		} finally {
			loadingImages = false;
		}
	}

	$effect(() => {
		if (activePanel === 'media' && images.length === 0 && hasMore) {
			void loadMore();
		}
		if (activePanel === 'media' && audios.length === 0 && audioHasMore) {
			void loadMoreAudios();
		}
		if (activePanel === 'scene' && audios.length === 0 && audioHasMore) {
			void loadMoreAudios();
		}
	});

	async function loadMoreAudios() {
		if (loadingAudios || !audioHasMore) return;
		loadingAudios = true;
		try {
			const params = new URLSearchParams({ limit: '24' });
			if (audioNextCursor) params.set('cursor', audioNextCursor);
			const res = await fetch(`/api/audio?${params}`);
			if (!res.ok) return;
			const data = (await res.json()) as { audios: AudioDTO[]; nextCursor: string | null };
			audios = mergeAudios(audios, data.audios);
			audioNextCursor = data.nextCursor;
			audioHasMore = Boolean(data.nextCursor);
		} finally {
			loadingAudios = false;
		}
	}

	async function uploadImage(e: Event) {
		const input = e.target as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;
		const created = await uploadImageFile(file);
		if (created) {
			images = [
				{
					imageId: created.imageId,
					ownerUsername: '',
					contentType: created.contentType,
					storagePath: '',
					createdAt: new Date()
				},
				...images.filter((img) => img.imageId !== created.imageId)
			];
			newToast('success', '이미지가 업로드되었습니다.');
		} else {
			newToast('error', '이미지 업로드에 실패했습니다.');
		}
		input.value = '';
	}

	async function uploadAudio(e: Event) {
		const input = e.target as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;
		const created = await uploadAudioFile(file);
		if (created) {
			audios = [created, ...audios.filter((item) => item.audioId !== created.audioId)];
			activePanel = 'media';
			if (collapsed) collapsed = false;
			newToast('success', '미디어 보관함에 음악이 추가되었습니다.');
		} else {
			newToast('error', '오디오 업로드에 실패했습니다.');
		}
		input.value = '';
	}

	async function deleteAudio(audioId: string) {
		if (!confirm('음악을 삭제할까요?')) return;
		const res = await fetch(`/api/audio/${audioId}`, { method: 'DELETE' });
		if (res.ok) audios = audios.filter((item) => item.audioId !== audioId);
	}

	async function deleteImage(imageId: string) {
		if (isDefaultImageId(imageId)) return;
		if (!confirm('이미지를 삭제할까요?')) return;
		const res = await fetch(`/api/image/${imageId}`, { method: 'DELETE' });
		if (res.ok) images = images.filter((img) => img.imageId !== imageId);
	}

	function insertImage(imageId: string) {
		const src = resolveImageSrc(imageId);
		if (!src) return;
		editor?.chain().focus().insertContent({
			type: 'image',
			attrs: { src, imageId }
		}).run();
	}

	function insertAudio(audio: AudioDTO) {
		editor
			?.chain()
			.focus()
			.insertAudio({
				src: audio.src,
				audioId: audio.audioId,
				name: audio.name
			})
			.run();
	}

	async function renameAudio(audioId: string, name: string, previous: string) {
		const trimmed = name.trim();
		if (!trimmed || trimmed === previous.trim()) return;
		const res = await fetch(`/api/audio/${audioId}`, {
			method: 'PATCH',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ name: trimmed })
		});
		if (!res.ok) {
			newToast('error', '음악 이름 변경에 실패했습니다.');
			return;
		}
		const updated = (await res.json()) as AudioDTO;
		audios = audios.map((item) => (item.audioId === audioId ? updated : item));
	}

	function toggleCollapsed() {
		collapsed = !collapsed;
	}
</script>

<aside class="sidebar" class:sidebar--collapsed={collapsed} aria-label="에디터 사이드바">
	<div class="sidebar__tabbar">
		<button
			type="button"
			class="sidebar__collapse-btn"
			title={collapsed ? '사이드바 펼치기' : '사이드바 접기'}
			aria-expanded={!collapsed}
			onclick={toggleCollapsed}
		>
			<span class="material-symbols-outlined" aria-hidden="true">
				{collapsed ? 'chevron_right' : 'chevron_left'}
			</span>
		</button>
		{#each panels as panel (panel.id)}
			<button
				type="button"
				class="sidebar__tab"
				class:sidebar__tab--active={activePanel === panel.id}
				title={panel.label}
				aria-label={panel.label}
				aria-selected={activePanel === panel.id}
				onclick={() => selectPanel(panel.id)}
			>
				<span class="material-symbols-outlined" aria-hidden="true">{panel.icon}</span>
			</button>
		{/each}
	</div>

	<div class="sidebar__content" class:sidebar__content--collapsed={collapsed}>
			<div class="sidebar__panel" class:sidebar__panel--hidden={activePanel !== 'settings'}>
				<NovelSettingsPanel
					{novelId}
					bind:visibility
					bind:coverImage
					{images}
					{hasMore}
					onLoadMore={loadMore}
					embedded
					onMetaChange={onMetaChange}
				/>
			</div>
			<div class="sidebar__panel" class:sidebar__panel--hidden={activePanel !== 'media'}>
				<div class="sidebar__section sidebar__section--compact">
					<div class="sidebar__section-label">업로드</div>
					<div class="sidebar__nav sidebar__nav--tools">
						<label class="sidebar__link sidebar__link--upload">
							<span class="material-symbols-outlined sidebar__link-icon" aria-hidden="true">add_photo_alternate</span>
							<span class="sidebar__link-label">이미지</span>
							<input type="file" accept="image/*" hidden onchange={uploadImage} />
						</label>
						<label class="sidebar__link sidebar__link--upload">
							<span class="material-symbols-outlined sidebar__link-icon" aria-hidden="true">music_note</span>
							<span class="sidebar__link-label">음악</span>
							<input type="file" accept="audio/*" hidden onchange={uploadAudio} />
						</label>
					</div>
					<p class="sidebar__hint">
						이미지·음악을 본문으로 드래그하거나 더블클릭으로 삽입하세요. 이미지는 페이지 배경으로, 음악은 구간 배경음악으로 드래그할 수 있습니다.
					</p>
				</div>
				<div class="sidebar__media" bind:this={scrollEl}>
					<div class="sidebar__section-label sidebar__section-label--inline">이미지</div>
					<div class="grid">
						{#each images as img (img.imageId)}
							<div
								class="tile"
								role="button"
								tabindex="0"
								draggable="true"
								ondragstart={(e) =>
									setImageDragData(e, {
										imageId: img.imageId,
										src: resolveImageSrc(img.imageId) ?? `/api/image/${img.imageId}`
									})}
								ondragend={clearSidebarDragState}
								onmousedown={(e) => e.stopPropagation()}
								ondblclick={() => insertImage(img.imageId)}
							>
								<img src="/api/image/{img.imageId}" alt="" draggable="false" />
								<button type="button" class="del" aria-label="삭제" onclick={() => deleteImage(img.imageId)}>×</button>
							</div>
						{/each}
						{#each DEFAULT_MEDIA_IMAGES as img (img.imageId)}
							<div
								class="tile"
								role="button"
								tabindex="0"
								draggable="true"
								ondragstart={(e) => setImageDragData(e, { imageId: img.imageId, src: img.src })}
								ondragend={clearSidebarDragState}
								onmousedown={(e) => e.stopPropagation()}
								ondblclick={() => insertImage(img.imageId)}
							>
								<img src={img.src} alt="" draggable="false" />
							</div>
						{/each}
					</div>
					<InfiniteScroll {hasMore} onLoadMore={loadMore} root={scrollEl ?? null} />

					<div class="sidebar__section-label sidebar__section-label--inline audio-heading">음악</div>
					{#if audios.length === 0}
						<p class="sidebar__empty">업로드한 음악이 여기에 표시됩니다.</p>
					{:else}
						<div class="audio-list">
							{#each audios as audio (audio.audioId)}
								<div
									class="audio-tile"
									role="button"
									tabindex="0"
									draggable="true"
									ondragstart={(e) =>
										setAudioDragData(e, {
											audioId: audio.audioId,
											src: audio.src,
											name: audio.name
										})}
									ondragend={clearSidebarDragState}
									onmousedown={(e) => {
										if ((e.target as HTMLElement).closest('input, button')) return;
										e.stopPropagation();
									}}
									ondblclick={() => insertAudio(audio)}
								>
									<span class="material-symbols-outlined audio-tile__icon" aria-hidden="true"
										>music_note</span
									>
									<input
										class="audio-tile__name"
										value={displayAudioName(audio.name)}
										title="음악 이름"
										onclick={(e) => e.stopPropagation()}
										onmousedown={(e) => e.stopPropagation()}
										onkeydown={(e) => e.stopPropagation()}
										onchange={(e) => renameAudio(audio.audioId, e.currentTarget.value, audio.name)}
										onblur={(e) => renameAudio(audio.audioId, e.currentTarget.value, audio.name)}
									/>
									<button
										type="button"
										class="del"
										aria-label="삭제"
										onclick={(e) => {
											e.stopPropagation();
											void deleteAudio(audio.audioId);
										}}>×</button
									>
								</div>
							{/each}
						</div>
					{/if}
					<InfiniteScroll hasMore={audioHasMore} onLoadMore={loadMoreAudios} root={scrollEl ?? null} />
				</div>
			</div>
			{#if activePanel === 'scene'}
				<div class="sidebar__panel">
					<SceneSettingsPanel
						{editor}
						{images}
						{hasMore}
						onLoadMore={loadMore}
						{audios}
						audioHasMore={audioHasMore}
						onLoadMoreAudios={loadMoreAudios}
						embedded
					/>
				</div>
			{/if}
			<div class="sidebar__panel" class:sidebar__panel--hidden={activePanel !== 'text'}>
				<TextSettingsPanel {editor} embedded />
			</div>
			<div class="sidebar__panel" class:sidebar__panel--hidden={activePanel !== 'theme'}>
				<ThemeManagerPanel {editor} {images} {hasMore} onLoadMore={loadMore} embedded />
			</div>
		</div>
</aside>

<style>
	.sidebar {
		width: 15rem;
		flex-shrink: 0;
		align-self: stretch;
		height: 100%;
		max-height: 100%;
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		padding: 0.75rem;
		background: var(--bg-secondary);
		border-right: 1px solid var(--border-color);
		min-height: 0;
		min-width: 0;
		overflow: hidden;
		transition: width 180ms ease, padding 180ms ease;
	}

	@media (max-width: 900px) {
		.sidebar {
			width: 100%;
			height: auto;
			max-height: min(40vh, 280px);
			flex: 0 0 auto;
			align-self: auto;
			border-right: none;
			border-bottom: 1px solid var(--border-color);
		}

		.sidebar--collapsed {
			width: 100%;
			max-height: none;
		}
	}

	.sidebar--collapsed {
		width: 4.25rem;
		padding: 0.75rem 0.375rem;
		overflow: hidden;
	}

	.sidebar__tabbar {
		display: flex;
		align-items: center;
		gap: 0.25rem;
		flex-shrink: 0;
		min-width: 0;
		padding-bottom: 0.35rem;
		border-bottom: 1px solid var(--border-color);
		overflow-x: auto;
		scrollbar-width: none;
	}

	.sidebar__tabbar::-webkit-scrollbar {
		display: none;
	}

	.sidebar--collapsed .sidebar__tabbar {
		flex-direction: column;
		align-items: center;
		overflow-x: visible;
		overflow-y: auto;
		border-bottom: none;
		padding-bottom: 0;
	}

	.sidebar__collapse-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 2rem;
		height: 2rem;
		padding: 0;
		border: none;
		border-radius: 0.5rem;
		background: transparent;
		color: var(--text-muted);
		cursor: pointer;
		flex-shrink: 0;
	}

	.sidebar__collapse-btn:hover {
		background: rgba(150, 89, 255, 0.08);
		color: var(--text-primary);
	}

	.sidebar__collapse-btn .material-symbols-outlined {
		font-size: 1.25rem;
		line-height: 1;
	}

	.sidebar__tab {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 2rem;
		height: 2rem;
		padding: 0;
		border: none;
		border-radius: 0.5rem 0.5rem 0 0;
		background: transparent;
		color: var(--text-secondary);
		cursor: pointer;
		flex-shrink: 0;
		transition: background-color 120ms ease, color 120ms ease;
	}

	.sidebar__tab:hover {
		background: rgba(150, 89, 255, 0.06);
		color: var(--text-primary);
	}

	.sidebar__tab--active {
		background: var(--bg-primary);
		color: var(--symbol-color);
		box-shadow: inset 0 -2px 0 var(--symbol-color);
	}

	.sidebar__tab .material-symbols-outlined {
		font-size: 1.2rem;
		line-height: 1;
	}

	.sidebar--collapsed .sidebar__tab {
		border-radius: 0.5rem;
		box-shadow: none;
	}

	.sidebar--collapsed .sidebar__tab--active {
		background: rgba(150, 89, 255, 0.1);
	}

	.sidebar__content--collapsed {
		display: none !important;
		height: 0;
		min-height: 0;
		overflow: hidden;
		visibility: hidden;
		pointer-events: none;
	}

	.sidebar--collapsed .sidebar__content {
		display: none !important;
	}

	.sidebar__section-label {
		padding: 0 0.375rem;
		margin-bottom: 0.35rem;
		font-size: 0.75rem;
		font-weight: 700;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: var(--text-muted);
		white-space: nowrap;
		overflow: hidden;
	}

	.sidebar__nav {
		display: grid;
		gap: 0.25rem;
	}

	.sidebar__link {
		display: flex;
		align-items: center;
		gap: 0.625rem;
		padding: 0.625rem 0.75rem;
		border-radius: 0.625rem;
		border: none;
		background: transparent;
		width: 100%;
		text-align: start;
		color: var(--text-secondary);
		font-size: 0.9375rem;
		font-weight: 600;
		cursor: pointer;
		transition: background-color 120ms ease, color 120ms ease;
	}

	.sidebar__link:hover {
		background: rgba(150, 89, 255, 0.06);
		color: var(--text-primary);
	}

	.sidebar__link-icon {
		font-size: 1.25rem;
		line-height: 1;
		flex-shrink: 0;
	}

	.sidebar__link-label {
		white-space: nowrap;
		overflow: hidden;
		flex: 1 1 auto;
		min-width: 0;
	}

	.sidebar__content {
		flex: 1;
		min-height: 0;
		min-width: 0;
		display: flex;
		flex-direction: column;
		overflow: hidden;
		position: relative;
	}
	.sidebar__panel {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		min-height: 0;
		min-width: 0;
		overflow: hidden;
	}

	.sidebar__panel--hidden {
		display: none !important;
		visibility: hidden;
		pointer-events: none;
	}

	.sidebar__section--compact {
		flex-shrink: 0;
	}

	.sidebar__hint {
		margin: 0.35rem 0 0;
		padding: 0 0.375rem;
		font-size: 0.6875rem;
		line-height: 1.45;
		color: var(--text-muted);
	}

	.sidebar__media {
		flex: 1;
		min-height: 0;
		min-width: 0;
		overflow-y: auto;
		overflow-x: hidden;
		margin-top: 0.5rem;
		padding: 0 0.125rem 1.25rem;
	}

	.sidebar__empty {
		margin: 0.5rem 0 0;
		padding: 0 0.375rem;
		font-size: 0.75rem;
		color: var(--text-muted);
	}

	.sidebar :global(.input),
	.sidebar :global(input:not([type='color']):not([type='checkbox']):not([type='radio'])),
	.sidebar :global(select),
	.sidebar :global(textarea) {
		box-sizing: border-box;
		max-width: 100%;
		width: 100%;
		min-width: 0;
	}

	.sidebar :global(.panel--embedded) {
		min-width: 0;
		height: 100%;
		max-height: 100%;
		overflow-x: hidden;
		overflow-y: auto;
		box-sizing: border-box;
		padding: 0 0.125rem 1.25rem;
		-webkit-overflow-scrolling: touch;
	}

	.grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.45rem;
	}

	.tile {
		position: relative;
		aspect-ratio: 1;
		border-radius: 0.5rem;
		overflow: hidden;
		cursor: grab;
		border: 1px solid var(--border-color);
		background: #fff;
	}

	.tile img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		pointer-events: none;
		user-select: none;
		-webkit-user-drag: none;
	}

	.tile:active,
	.audio-tile:active {
		cursor: grabbing;
	}

	.sidebar__section-label--inline {
		margin-top: 0.25rem;
		margin-bottom: 0.45rem;
		text-transform: none;
		letter-spacing: normal;
		font-size: 0.8125rem;
	}

	.audio-heading {
		margin-top: 0.85rem;
	}

	.audio-list {
		display: grid;
		gap: 0.45rem;
		margin-bottom: 0.5rem;
	}

	.audio-tile {
		position: relative;
		display: flex;
		align-items: center;
		gap: 0.45rem;
		padding: 0.55rem 0.65rem;
		border-radius: 0.5rem;
		border: 1px solid var(--border-color);
		background: #fff;
		cursor: grab;
		min-width: 0;
	}

	.audio-tile__icon {
		font-size: 1.25rem;
		line-height: 1;
		color: var(--symbol-color);
		flex-shrink: 0;
	}

	.audio-tile__name {
		flex: 1;
		min-width: 0;
		border: none;
		background: transparent;
		font-size: 0.75rem;
		font-weight: 600;
		color: var(--text-secondary);
		padding: 0;
		outline: none;
	}

	.audio-tile__name:focus {
		color: var(--text-primary);
	}

	.del {
		position: absolute;
		top: 0.2rem;
		right: 0.2rem;
		width: 1.25rem;
		height: 1.25rem;
		border: none;
		border-radius: 50%;
		background: rgba(0, 0, 0, 0.55);
		color: #fff;
		cursor: pointer;
		font-size: 0.85rem;
		line-height: 1;
	}

	.sidebar__link--upload {
		cursor: pointer;
	}
</style>
