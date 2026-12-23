<script lang="ts">
	let {
		coverImage,
		eager = false
	}: {
		coverImage: string | null;
		eager?: boolean;
	} = $props();
</script>

<div class="cover-tile">
	{#if coverImage}
		<img src={coverImage} alt="" loading={eager ? 'eager' : 'lazy'} decoding="async" />
	{:else}
		<div class="cover-tile__fallback"></div>
	{/if}
</div>

<style>
	.cover-tile {
		flex: 0 0 auto;
		height: 100%;
		aspect-ratio: 3 / 4;
		overflow: hidden;
		margin: 0;
		padding: 0;
		border-radius: 0;
	}

	.cover-tile img,
	.cover-tile__fallback {
		width: 100%;
		height: 100%;
		margin: 0;
		padding: 0;
		border: 0;
		object-fit: cover;
		display: block;
	}

	.cover-tile__fallback {
		background: linear-gradient(145deg, #1e1635 0%, #2a1f4d 100%);
	}
</style>
