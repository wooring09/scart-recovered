<script lang="ts">
	import { page } from '$app/state';
	import SiteLayout from '$lib/components/SiteLayout.svelte';
	import Toast from '$lib/components/Toast.svelte';
	import { afterNavigate } from '$app/navigation';
	import { handleNovelListEnter } from '$lib/utils/novel-animation';
	import '../style/main.scss';

	let { children, data } = $props();

	const isNovelChrome = $derived.by(() => {
		const path = page.url.pathname;
		if (path.includes('/create') || path.includes('/search')) return false;
		return /^\/novel\/[^/]+(\/edit)?$/.test(path);
	});

	afterNavigate(({ to }) => {
		if (!to) return;
		const path = to.url.pathname;
		const isNovelRead = /^\/novel\/[^/]+$/.test(path);
		if (!isNovelRead) {
			handleNovelListEnter();
		}
	});
</script>

<svelte:head>
	<link rel="icon" href="/image/icon.png" />
	<link
		rel="stylesheet"
		href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200"
	/>
	<link
		rel="stylesheet"
		href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;600;700&family=Noto+Serif+KR:wght@400;600;700&display=swap"
	/>
</svelte:head>

{#if isNovelChrome}
	{@render children()}
	<Toast />
{:else}
	<SiteLayout user={data.user} uid={data.uid} authAccount={data.authAccount}>
		{@render children()}
	</SiteLayout>
{/if}

<style>
	:global(html) {
		overflow-y: auto;
		scroll-behavior: auto;
	}
</style>
