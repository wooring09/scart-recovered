<script lang="ts">
	import InfiniteScroll from '$lib/components/InfiniteScroll.svelte';
	import { DEFAULT_MEDIA_IMAGES, buildMediaGallery } from '$lib/editor/default-images';
	import type { ImageDTO } from '$lib/server/model/image';

	let {
		images,
		hasMore,
		onLoadMore,
		selectedImageId = null,
		onSelect,
		emptyLabel = '업로드된 이미지가 없습니다.'
	}: {
		images: ImageDTO[];
		hasMore: boolean;
		onLoadMore: () => Promise<void>;
		selectedImageId?: string | null;
		onSelect: (imageId: string) => void;
		emptyLabel?: string;
	} = $props();

	let scrollEl: HTMLElement | undefined = $state();

	const gallery = $derived(buildMediaGallery(images));
</script>

<div class="strip">
	{#if gallery.length === 0}
		<p class="strip__empty">{emptyLabel}</p>
	{:else}
		<div class="strip__scroll" bind:this={scrollEl}>
			<div class="strip__track">
				{#each gallery as img (img.imageId)}
					<button
						type="button"
						class="strip__tile"
						class:strip__tile--selected={selectedImageId === img.imageId}
						title="이미지 선택"
						onclick={() => onSelect(img.imageId)}
					>
						<img src={img.src} alt="" loading="lazy" decoding="async" />
					</button>
				{/each}
				<InfiniteScroll {hasMore} onLoadMore={onLoadMore} root={scrollEl ?? null} direction="horizontal" />
			</div>
		</div>
	{/if}
</div>

<style>
	.strip {
		margin-top: 0.5rem;
		min-width: 0;
	}

	.strip__empty {
		margin: 0;
		padding: 0.35rem 0;
		font-size: 0.6875rem;
		line-height: 1.45;
		color: var(--text-muted);
	}

	.strip__scroll {
		overflow-x: auto;
		overflow-y: hidden;
		min-width: 0;
		-webkit-overflow-scrolling: touch;
		scrollbar-width: thin;
	}

	.strip__scroll::-webkit-scrollbar {
		height: 4px;
	}

	.strip__scroll::-webkit-scrollbar-thumb {
		background: var(--border-color);
		border-radius: 999px;
	}

	.strip__track {
		display: inline-flex;
		align-items: stretch;
		gap: 0.4rem;
		min-height: 3.75rem;
		padding-bottom: 0.15rem;
	}

	.strip__tile {
		flex: 0 0 auto;
		width: 3.75rem;
		height: 3.75rem;
		padding: 0;
		border: 2px solid var(--border-color);
		border-radius: 0.45rem;
		background: #fff;
		overflow: hidden;
		cursor: pointer;
		transition: border-color 120ms ease, box-shadow 120ms ease;
	}

	.strip__tile:hover {
		border-color: rgba(150, 89, 255, 0.45);
	}

	.strip__tile--selected {
		border-color: var(--symbol-color);
		box-shadow: 0 0 0 1px var(--symbol-color);
	}

	.strip__tile img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
</style>
