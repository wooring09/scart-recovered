<script lang="ts">
	import { beforeNavigate } from '$app/navigation';
	import { onMount } from 'svelte';
	import NovelNav from '$lib/components/NovelNav.svelte';
	import NovelDocumentRenderer from '$lib/components/reader/NovelDocumentRenderer.svelte';
	import { exitNovel, handleNovelPageEnter } from '$lib/utils/novel-animation';

	const NAV_FADE_PX = 96;
	const NAV_UNPIN_PX = 8;

	let { data } = $props();
	let allowLeave = $state(false);
	let navOpacity = $state(1);
	let navPinned = $state(true);
	let navAnchorY = 0;

	function syncNavOpacity() {
		const y = window.scrollY;
		if (navPinned) {
			navOpacity = 1;
			navAnchorY = y;
			return;
		}
		if (y < navAnchorY) navAnchorY = y;
		navOpacity = Math.min(1, Math.max(0, 1 - (y - navAnchorY) / NAV_FADE_PX));
	}

	function onScroll() {
		const y = window.scrollY;
		if (navPinned && y > navAnchorY + NAV_UNPIN_PX) {
			navPinned = false;
			navAnchorY = y;
		}
		syncNavOpacity();
	}

	function revealNav() {
		navPinned = true;
		navOpacity = 1;
		navAnchorY = window.scrollY;
	}

	beforeNavigate(({ to, cancel }) => {
		if (allowLeave || !to) return;

		const dest = `${to.url.pathname}${to.url.search}`;
		const novelBase = `/novel/${data.novel.novelId}`;
		if (dest === novelBase || dest.startsWith(`${novelBase}/`)) return;

		cancel();
		allowLeave = true;
		void exitNovel(data.novel.novelId, dest || '/');
	});

	function leaveNovel() {
		allowLeave = true;
		void exitNovel(data.novel.novelId, '/');
	}

	onMount(() => {
		handleNovelPageEnter();
		navAnchorY = window.scrollY;
		window.addEventListener('scroll', onScroll, { passive: true });
		return () => window.removeEventListener('scroll', onScroll);
	});
</script>

<svelte:head>
	<title>SCART - {data.novel.title}</title>
	<link rel="icon" href={data.novel.coverImage} />
</svelte:head>

<div class="novel-read-page" style:--novel-nav-offset="{navOpacity * 4}rem">
	{#if navOpacity < 0.08}
		<button type="button" class="novel-read-page__top-hit" aria-label="헤더 표시" onclick={revealNav}></button>
	{/if}
	<NovelNav
		novel={data.novel}
		isOwner={data.isOwner}
		mode="read"
		opacity={navOpacity}
		onExit={leaveNovel}
	/>
	<NovelDocumentRenderer
		title={data.novel.title}
		authorName={data.novel.authorName}
		doc={data.novel.contentJson}
		themes={data.themes}
	/>
</div>

<style>
	.novel-read-page {
		min-height: 100vh;
		width: 100%;
		padding-top: 4rem;
		background: var(--bg-primary);
	}

	.novel-read-page__top-hit {
		position: fixed;
		top: 0;
		inset-inline: 0;
		z-index: 48;
		height: 4rem;
		margin: 0;
		padding: 0;
		border: none;
		background: transparent;
		cursor: pointer;
	}
</style>
