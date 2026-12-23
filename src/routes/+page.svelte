<script lang="ts">
	import Hero from '$lib/components/Hero.svelte';
	import NovelsList from '$lib/components/NovelsList.svelte';

	let { data } = $props();
</script>

<Hero coverCards={data.coverCards} />

<div class="mb-12">
	<div class="section-header">
		<h2 class="text-title">인기 웹소설</h2>
		<a href="/explore" class="see-all">
			<span>전체 보기</span>
			<span class="material-symbols-outlined">arrow_right_alt</span>
		</a>
	</div>
	<NovelsList novels={data.novels} />
</div>

<style>
	.section-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 1.5rem;
		padding: 0 24px;
	}

	.see-all {
		display: flex;
		align-items: center;
		gap: 4px;
		font-weight: 600;
		color: var(--symbol-color);
		text-decoration: none;
	}
</style>
