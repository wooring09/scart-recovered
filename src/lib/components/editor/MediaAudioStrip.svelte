<script lang="ts">
	import InfiniteScroll from '$lib/components/InfiniteScroll.svelte';
	import { displayAudioName } from '$lib/editor/audio-utils';
	import { setAudioDragData, clearSidebarDragState } from '$lib/editor/drag';
	import type { AudioDTO } from '$lib/server/model/audio';

	let {
		audios,
		hasMore,
		onLoadMore,
		selectedAudioId = null,
		onSelect,
		emptyLabel = '미디어 탭에서 음악을 업로드하세요.'
	}: {
		audios: AudioDTO[];
		hasMore: boolean;
		onLoadMore: () => Promise<void>;
		selectedAudioId?: string | null;
		onSelect: (audio: AudioDTO) => void;
		emptyLabel?: string;
	} = $props();

	let scrollEl: HTMLElement | undefined = $state();
</script>

<div class="audio-strip">
	{#if audios.length === 0 && !hasMore}
		<p class="audio-strip__empty">{emptyLabel}</p>
	{:else}
		<div class="audio-strip__scroll" bind:this={scrollEl}>
			{#each audios as audio (audio.audioId)}
				<div
					class="audio-strip__item"
					class:audio-strip__item--selected={selectedAudioId === audio.audioId}
					role="button"
					tabindex="0"
					title={displayAudioName(audio.name)}
					draggable="true"
					ondragstart={(e) =>
						setAudioDragData(e, {
							audioId: audio.audioId,
							src: audio.src,
							name: audio.name
						})}
					ondragend={clearSidebarDragState}
					onkeydown={(e) => {
						if (e.key === 'Enter' || e.key === ' ') {
							e.preventDefault();
							onSelect(audio);
						}
					}}
					onclick={() => onSelect(audio)}
				>
					<span class="material-symbols-outlined audio-strip__icon" aria-hidden="true">music_note</span>
					<span class="audio-strip__label">{displayAudioName(audio.name)}</span>
				</div>
			{/each}
			<InfiniteScroll {hasMore} {onLoadMore} root={scrollEl ?? null} />
		</div>
	{/if}
</div>

<style>
	.audio-strip {
		margin-top: 0.5rem;
		min-width: 0;
	}

	.audio-strip__empty {
		margin: 0;
		padding: 0.5rem 0.35rem;
		font-size: 0.6875rem;
		line-height: 1.45;
		color: var(--text-muted);
	}

	.audio-strip__scroll {
		max-height: 9.5rem;
		overflow-y: auto;
		overflow-x: hidden;
		border: 1px solid var(--border-color);
		border-radius: 0.5rem;
		background: var(--bg-primary);
		-webkit-overflow-scrolling: touch;
		scrollbar-width: thin;
	}

	.audio-strip__scroll::-webkit-scrollbar {
		width: 4px;
	}

	.audio-strip__scroll::-webkit-scrollbar-thumb {
		background: var(--border-color);
		border-radius: 999px;
	}

	.audio-strip__item {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		width: 100%;
		padding: 0.5rem 0.6rem;
		border: none;
		border-bottom: 1px solid var(--border-color);
		background: transparent;
		cursor: grab;
		text-align: start;
		box-sizing: border-box;
	}

	.audio-strip__item:last-of-type {
		border-bottom: none;
	}

	.audio-strip__item:hover {
		background: rgba(150, 89, 255, 0.06);
	}

	.audio-strip__item:active {
		cursor: grabbing;
	}

	.audio-strip__item--selected {
		background: rgba(150, 89, 255, 0.1);
	}

	.audio-strip__icon {
		flex-shrink: 0;
		font-size: 1.1rem;
		line-height: 1;
		color: var(--symbol-color);
	}

	.audio-strip__label {
		flex: 1;
		min-width: 0;
		font-size: 0.75rem;
		font-weight: 600;
		color: var(--text-secondary);
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
</style>
