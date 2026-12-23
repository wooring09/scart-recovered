<script lang="ts">
	import type { NovelDTO } from '$lib/server/model/novel';
	import NovelCard from './NovelCard.svelte';

	let { novels }: { novels: NovelDTO[] } = $props();
</script>

<div id="novels-list">
	{#if novels.length > 0}
		<div class="grid grid--novels">
			{#each novels as novel (novel.novelId)}
				<NovelCard {novel} />
			{/each}
		</div>
	{:else}
		<p class="empty-msg">소설을 찾을 수 없습니다.</p>
	{/if}
</div>

<style>
	.grid--novels {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
		gap: 16px;
		padding: 24px;
		max-width: 1200px;
		margin: 0 auto;
	}

	.empty-msg {
		text-align: center;
		padding: 48px;
		color: var(--text-muted);
	}
</style>
