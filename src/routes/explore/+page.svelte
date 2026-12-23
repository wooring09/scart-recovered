<script lang="ts">
	import { goto } from '$app/navigation';
	import NovelsList from '$lib/components/NovelsList.svelte';
	import UserCard from '$lib/components/UserCard.svelte';
	import InfiniteScroll from '$lib/components/InfiniteScroll.svelte';
	import type { NovelDTO } from '$lib/server/model/novel';
	import type { UserDTO } from '$lib/server/model/user';

	let { data } = $props();

	let searchInput = $state(data.query);
	let novels = $state<NovelDTO[]>([...data.novels]);
	let users = $state<UserDTO[]>([...data.users]);
	let novelSkip = $state(data.novelSkip);
	let userSkip = $state(data.userSkip);
	let hasMoreNovels = $state(data.hasMoreNovels);
	let hasMoreUsers = $state(data.hasMoreUsers);
	const limit = data.limit;
	const query = $derived(data.query);

	$effect.pre(() => {
		searchInput = data.query;
		novels = [...data.novels];
		users = [...data.users];
		novelSkip = data.novelSkip;
		userSkip = data.userSkip;
		hasMoreNovels = data.hasMoreNovels;
		hasMoreUsers = data.hasMoreUsers;
	});

	function onSearch(e: Event) {
		e.preventDefault();
		const q = searchInput.trim();
		if (q) {
			goto(`/explore?q=${encodeURIComponent(q)}`);
		} else {
			goto('/explore');
		}
	}

	async function loadMoreNovels() {
		const params = new URLSearchParams({
			skip: String(novelSkip),
			limit: String(limit),
			type: 'novels'
		});
		if (query) params.set('q', query);

		const res = await fetch(`/explore?${params.toString()}`);
		const json = await res.json();
		if (json.novels?.length) {
			novels = [...novels, ...json.novels];
			novelSkip += json.novels.length;
			hasMoreNovels = json.hasMoreNovels;
		} else {
			hasMoreNovels = false;
		}
	}

	async function loadMoreUsers() {
		if (!query) return;
		const params = new URLSearchParams({
			q: query,
			skip: String(userSkip),
			limit: String(limit),
			type: 'users'
		});

		const res = await fetch(`/explore?${params.toString()}`);
		const json = await res.json();
		if (json.users?.length) {
			users = [...users, ...json.users];
			userSkip += json.users.length;
			hasMoreUsers = json.hasMoreUsers;
		} else {
			hasMoreUsers = false;
		}
	}
</script>

<svelte:head>
	<title>{query ? `SCART - "${query}" 탐색` : 'SCART - 탐색'}</title>
</svelte:head>

<div class="explore-page">
	<header class="explore-header">
		<h1 class="text-title">탐색</h1>
		<form class="search-form" onsubmit={onSearch}>
			<input
				class="input"
				type="search"
				placeholder="소설 제목 또는 사용자 이름 검색..."
				bind:value={searchInput}
			/>
			<button type="submit" class="symbol-btn">검색</button>
		</form>
	</header>

	{#if query}
		<section class="section">
			<h2 class="section-title">소설 · "{query}"</h2>
			{#if novels.length}
				<NovelsList {novels} />
			{:else}
				<p class="empty">일치하는 소설이 없습니다.</p>
			{/if}
			{#if hasMoreNovels}
				<div class="load-more-wrap">
					<button class="normal-btn" type="button" onclick={loadMoreNovels}>소설 더 보기</button>
				</div>
			{/if}
		</section>

		<section class="section">
			<h2 class="section-title">사용자 · "{query}"</h2>
			{#if users.length}
				<div class="users-grid">
					{#each users as user (user.uid)}
						<UserCard {user} />
					{/each}
				</div>
			{:else}
				<p class="empty">일치하는 사용자가 없습니다.</p>
			{/if}
			{#if hasMoreUsers}
				<div class="load-more-wrap">
					<button class="normal-btn" type="button" onclick={loadMoreUsers}>사용자 더 보기</button>
				</div>
			{/if}
		</section>
	{:else}
		<section class="section">
			<h2 class="section-title">인기 웹소설</h2>
			<NovelsList {novels} />
			<InfiniteScroll hasMore={hasMoreNovels} onLoadMore={loadMoreNovels} />
		</section>
	{/if}
</div>

<style>
	.explore-page {
		max-width: 1200px;
		margin: 0 auto;
	}

	.explore-header {
		padding: 0 1.5rem 1rem;
	}

	.explore-header h1 {
		margin: 0 0 1rem;
	}

	.search-form {
		display: flex;
		gap: 0.75rem;
		align-items: center;
	}

	.search-form :global(.input) {
		flex: 1;
	}

	.section {
		margin-bottom: 2rem;
	}

	.section-title {
		margin: 0 0 1rem 1.5rem;
		font-size: 1.125rem;
		font-weight: 700;
		color: var(--text-primary);
	}

	.users-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
		gap: 16px;
		padding: 0 24px;
	}

	.empty {
		text-align: center;
		color: var(--text-muted);
		padding: 2rem 1.5rem;
	}

	.load-more-wrap {
		text-align: center;
		padding: 1.5rem;
	}
</style>
