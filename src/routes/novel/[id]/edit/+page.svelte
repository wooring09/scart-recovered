<script lang="ts">
	import NovelEditor from '$lib/components/editor/NovelEditor.svelte';
	import NovelNav from '$lib/components/NovelNav.svelte';
	import { onMount } from 'svelte';

	let { data } = $props();

	onMount(() => {
		const html = document.documentElement;
		const body = document.body;
		const prevHtmlOverflow = html.style.overflow;
		const prevBodyOverflow = body.style.overflow;

		html.style.overflow = 'hidden';
		body.style.overflow = 'hidden';

		return () => {
			html.style.overflow = prevHtmlOverflow;
			body.style.overflow = prevBodyOverflow;
		};
	});
</script>

<svelte:head><title>SCART - 편집</title></svelte:head>

<div class="edit-page">
	<NovelNav novel={data.novel} mode="edit" fixed={false} />
	<div class="edit-body">
		<NovelEditor novel={data.novel} />
	</div>
</div>

<style>
	.edit-page {
		position: fixed;
		inset: 0;
		display: flex;
		flex-direction: column;
		overflow: hidden;
		background: var(--bg-primary);
	}

	.edit-body {
		flex: 1;
		min-height: 0;
		display: flex;
		flex-direction: column;
		overflow: hidden;
	}

	.edit-body :global(.novel-editor) {
		flex: 1;
		min-height: 0;
		width: 100%;
	}
</style>
