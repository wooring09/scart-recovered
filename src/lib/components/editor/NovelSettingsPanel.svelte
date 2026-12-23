<script lang="ts">
	import { goto } from '$app/navigation';
	import { newToast } from '$lib/stores/toast';
	import { coverImageFromId, coverImageIdFromValue } from '$lib/editor/cover-image';
	import type { ImageDTO } from '$lib/server/model/image';
	import type { Visibility } from '$lib/server/model/novel';
	import MediaImageStrip from './MediaImageStrip.svelte';

	let {
		novelId,
		visibility = $bindable(),
		coverImage = $bindable(),
		images,
		hasMore,
		onLoadMore,
		embedded = false,
		onMetaChange
	}: {
		novelId: string;
		visibility: Visibility;
		coverImage: string;
		images: ImageDTO[];
		hasMore: boolean;
		onLoadMore: () => Promise<void>;
		embedded?: boolean;
		onMetaChange?: () => void;
	} = $props();

	let deleting = $state(false);

	const selectedCoverId = $derived(coverImageIdFromValue(coverImage));

	function selectCover(imageId: string) {
		coverImage = coverImageFromId(imageId);
		onMetaChange?.();
	}

	const visibilityOptions: { value: Visibility; label: string }[] = [
		{ value: 'public', label: '공개' },
		{ value: 'partial', label: '일부 공개' },
		{ value: 'private', label: '비공개' }
	];

	async function deleteNovel() {
		if (!confirm('정말 이 소설을 삭제하시겠습니까?')) return;
		deleting = true;
		try {
			const res = await fetch(`/api/novel/${novelId}`, { method: 'DELETE' });
			if (!res.ok) throw new Error('삭제 실패');
			newToast('success', '소설이 삭제되었습니다.');
			goto('/');
		} catch {
			newToast('error', '삭제에 실패했습니다.');
		} finally {
			deleting = false;
		}
	}
</script>

<aside class="panel" class:panel--embedded={embedded}>
	{#if !embedded}<h3>소설 설정</h3>{/if}

	<div class="field">
		<span>표지</span>
		{#if coverImage}
			<div class="cover-preview">
				<img src={coverImage} alt="현재 표지" />
			</div>
		{/if}
		<MediaImageStrip
			{images}
			{hasMore}
			{onLoadMore}
			selectedImageId={selectedCoverId}
			onSelect={selectCover}
			emptyLabel="미디어 탭에서 이미지를 업로드하세요."
		/>
	</div>

	<div class="field">
		<span>공개 범위</span>
		<div class="chip-row">
			{#each visibilityOptions as option (option.value)}
				<button
					type="button"
					class="chip"
					class:active={visibility === option.value}
					onclick={() => {
						visibility = option.value;
						onMetaChange?.();
					}}
				>
					{option.label}
				</button>
			{/each}
		</div>
	</div>

	<button class="delete-btn" type="button" onclick={deleteNovel} disabled={deleting}>
		{deleting ? '삭제 중…' : '소설 삭제'}
	</button>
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

	.field {
		display: block;
		margin-bottom: 0.85rem;
		border: none;
		padding: 0;
		min-width: 0;
	}

	.field > span {
		display: block;
		margin-bottom: 0.35rem;
		font-size: 0.75rem;
		font-weight: 600;
		color: var(--text-muted);
	}

	.input {
		box-sizing: border-box;
		max-width: 100%;
	}

	.chip-row {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
	}

	.chip {
		border: 1px solid var(--border-color);
		background: var(--bg-primary);
		border-radius: 999px;
		padding: 0.3rem 0.65rem;
		font-size: 0.75rem;
		font-weight: 600;
		color: var(--text-secondary);
		cursor: pointer;
		transition: background-color 120ms ease, border-color 120ms ease, color 120ms ease;
	}

	.chip:hover {
		border-color: var(--symbol-color);
		color: var(--text-primary);
	}

	.chip.active {
		border-color: var(--symbol-color);
		background: rgba(150, 89, 255, 0.1);
		color: var(--symbol-color);
	}

	.normal-btn {
		width: 100%;
		box-sizing: border-box;
		margin-top: 0.25rem;
	}

	.delete-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		align-self: flex-start;
		margin-top: 0.5rem;
		padding: 0.35rem 0.65rem;
		border: 1px solid var(--error);
		border-radius: 0.4rem;
		background: transparent;
		color: var(--error);
		font-size: 0.75rem;
		font-weight: 600;
		cursor: pointer;
	}

	.delete-btn:hover:not(:disabled) {
		background: rgba(239, 68, 68, 0.06);
	}

	.delete-btn:disabled {
		opacity: 0.6;
		cursor: wait;
	}

	.cover-preview {
		margin-bottom: 0.5rem;
		border: 1px solid var(--border-color);
		border-radius: 0.5rem;
		overflow: hidden;
		background: #fff;
	}

	.cover-preview img {
		display: block;
		width: 100%;
		aspect-ratio: 2 / 3;
		object-fit: cover;
	}

	.danger {
		color: var(--error);
		border-color: var(--error);
	}
</style>
