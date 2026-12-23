<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { UserDTO } from '$lib/server/model/user';
	import UserMenu from '$lib/components/UserMenu.svelte';
	import SiteSidebar from '$lib/components/SiteSidebar.svelte';
	import Toast from '$lib/components/Toast.svelte';
	import { goto } from '$app/navigation';
	import { handleNovelListEnter, removeOrphanZoomCards, resetZoomState } from '$lib/utils/novel-animation';
	import { onMount } from 'svelte';

	let {
		user = null,
		uid = null,
		authAccount = null,
		searchWord = '',
		children
	}: {
		user?: UserDTO | null;
		uid?: string | null;
		authAccount?: {
			email: string | null;
			displayName: string | null;
			photoURL: string | null;
		} | null;
		searchWord?: string;
		children: Snippet;
	} = $props();

	let inputWord = $state(searchWord);
	let sidebarCollapsed = $state(false);
	let mobileSidebarOpen = $state(false);
	let isMobile = $state(false);

	function onSearch() {
		const query = inputWord.trim();
		if (!query) return;
		goto(`/explore?q=${encodeURIComponent(query)}`);
	}

	function toggleSidebar() {
		if (isMobile) {
			mobileSidebarOpen = !mobileSidebarOpen;
		} else {
			sidebarCollapsed = !sidebarCollapsed;
		}
	}

	function closeMobileSidebar() {
		mobileSidebarOpen = false;
	}

	onMount(() => {
		handleNovelListEnter();
		if (typeof window !== 'undefined') {
			window.addEventListener('pageshow', () => {
				if (!sessionStorage.getItem('novel-exit-transition')) {
					removeOrphanZoomCards();
					resetZoomState();
				}
			});
		}

		const mql = window.matchMedia('(max-width: 900px)');
		const update = () => {
			isMobile = mql.matches;
			if (!isMobile) mobileSidebarOpen = false;
		};
		update();
		mql.addEventListener('change', update);
		return () => mql.removeEventListener('change', update);
	});
</script>

<svelte:head>
	<script src="https://cdn.tailwindcss.com"></script>
</svelte:head>

<div class="app-root">
	<header class="site-nav">
		<div class="nav-inner">
			<div class="nav-start">
				<button
					type="button"
					class="menu-button"
					aria-label="사이드바 열기/닫기"
					onclick={toggleSidebar}
				>
					<span class="material-symbols-outlined">menu</span>
				</button>

				<button type="button" class="logo-btn" onclick={() => goto('/')}>
					<img src="/image/icon.png" alt="SCART" class="logo-img" />
					<span class="logo-text">SCART</span>
				</button>
			</div>

			<form class="search-form" onsubmit={(e) => { e.preventDefault(); onSearch(); }}>
				<div class="search-wrap">
					<input
						type="text"
						class="input pl-10"
						placeholder="소설 제목 또는 사용자 이름 검색..."
						bind:value={inputWord}
					/>
					<span class="material-symbols-outlined search-icon">search</span>
				</div>
			</form>

			<div class="nav-end">
				<UserMenu {user} {uid} {authAccount} />
			</div>
		</div>
	</header>

	<button
		type="button"
		class="sidebar-overlay"
		class:sidebar-overlay--show={mobileSidebarOpen}
		aria-label="사이드바 닫기"
		onclick={closeMobileSidebar}
	></button>

	<div class="app-shell">
		<div
			class="sidebar-wrap"
			class:sidebar-wrap--collapsed={sidebarCollapsed && !isMobile}
			class:sidebar-wrap--mobile-open={mobileSidebarOpen}
		>
			<SiteSidebar {user} {uid} collapsed={sidebarCollapsed && !isMobile} onNavigate={closeMobileSidebar} />
		</div>

		<div class="content-shell">
			<main class="main-content">
				{@render children()}
			</main>

			<footer class="site-footer glass-effect">
				<div class="footer-inner">
					<div>
						<h3 class="footer-title">SCART</h3>
						<p class="footer-text">창작자와 독자를 연결하는 서천고등학교 웹소설 플랫폼입니다.</p>
					</div>
					<div>
						<h3 class="footer-title">Contributors</h3>
						<ul class="footer-list">
							<li>사이트 제작: 10815선우림</li>
							<li>소설: 서천고 웹소설 동아리 부원</li>
							<li>일러스트: 서천고 만화제작부 부원</li>
						</ul>
					</div>
					<div>
						<h3 class="footer-title">Support</h3>
						<ul class="footer-list">
							<li>FastaAI 동아리</li>
							<li>웹소설 동아리</li>
							<li>만화제작부</li>
						</ul>
					</div>
				</div>
				<div class="footer-copy">&copy; 2025 SCART. All rights reserved.</div>
			</footer>
		</div>
	</div>
</div>

<Toast />

<style>
	:global(body) {
		background-color: var(--bg-primary);
		color: var(--text-primary);
		overflow: hidden;
	}

	.app-root {
		position: fixed;
		inset: 0;
		display: flex;
		flex-direction: column;
		overflow: hidden;
		background: var(--bg-primary);
	}

	.site-nav {
		flex-shrink: 0;
		z-index: 50;
		background: #ffffff;
		border-bottom: 1px solid var(--border-color);
		box-shadow: 0 1px 8px rgba(15, 23, 42, 0.06);
	}

	.nav-inner {
		display: grid;
		grid-template-columns: 1fr minmax(0, 32rem) 1fr;
		align-items: center;
		height: 3.5rem;
		padding: 0 1.5rem;
		gap: 1rem;
	}

	.nav-start {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		justify-self: start;
		min-width: 0;
	}

	.nav-end {
		display: flex;
		align-items: center;
		justify-self: end;
		min-width: 0;
	}

	.menu-button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 2.25rem;
		height: 2.25rem;
		padding: 0;
		margin: 0;
		border: none;
		outline: none;
		box-shadow: none;
		background: transparent;
		color: var(--text-primary);
		cursor: pointer;
		border-radius: 0.375rem;
		flex-shrink: 0;
		-webkit-tap-highlight-color: transparent;
	}

	.menu-button:hover {
		background: var(--bg-tertiary);
	}

	.menu-button:focus,
	.menu-button:focus-visible,
	.menu-button:active {
		outline: none;
		box-shadow: none;
		border: none;
	}

	.menu-button .material-symbols-outlined {
		font-size: 1.5rem;
		line-height: 1;
	}

	.logo-btn {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		background: none;
		border: none;
		cursor: pointer;
		color: var(--text-primary);
		padding: 0.125rem 0;
	}

	.logo-img {
		width: 2.25rem;
		height: 2.25rem;
	}

	.logo-text {
		font-size: 1.25rem;
		font-weight: 800;
		color: #000;
		line-height: 1;
	}

	.search-form {
		width: 100%;
		min-width: 0;
		justify-self: stretch;
	}

	.search-wrap {
		position: relative;
	}

	.search-wrap :global(.input) {
		padding-top: 0.5rem;
		padding-bottom: 0.5rem;
		font-size: 0.9375rem;
	}

	.search-icon {
		position: absolute;
		left: 0.75rem;
		top: 50%;
		transform: translateY(-50%);
		color: var(--text-muted);
		pointer-events: none;
	}

	:global(.pl-10) {
		padding-left: 2.5rem;
	}

	.app-shell {
		flex: 1;
		min-height: 0;
		display: flex;
		overflow: hidden;
	}

	.sidebar-wrap {
		flex-shrink: 0;
		width: 15rem;
		overflow-x: hidden;
		overflow-y: auto;
		transition: width 180ms ease;
	}

	.sidebar-wrap--collapsed {
		width: 4.25rem;
	}

	.sidebar-overlay {
		display: none;
	}

	.content-shell {
		flex: 1;
		min-width: 0;
		min-height: 0;
		display: flex;
		flex-direction: column;
		overflow-y: auto;
	}

	.main-content {
		flex: 1;
		max-width: 80rem;
		width: 100%;
		margin: 0 auto;
		padding: 2rem 1rem;
	}

	.site-footer {
		margin-top: auto;
		background: var(--bg-secondary);
		border-top: 1px solid var(--border-color);
		padding: 2rem 1rem;
	}

	.footer-inner {
		max-width: 80rem;
		margin: 0 auto;
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
		gap: 2rem;
	}

	.footer-title {
		font-size: 1.125rem;
		font-weight: 600;
		margin-bottom: 1rem;
	}

	.footer-text,
	.footer-list {
		color: var(--text-secondary);
		font-size: 0.875rem;
	}

	.footer-list {
		list-style: none;
		padding: 0;
		margin: 0;
	}

	.footer-list li {
		margin-bottom: 0.5rem;
	}

	.footer-copy {
		max-width: 80rem;
		margin: 2rem auto 0;
		padding-top: 2rem;
		border-top: 1px solid var(--border-color);
		text-align: center;
		color: var(--text-muted);
		font-size: 0.875rem;
	}

	@media (max-width: 900px) {
		.sidebar-wrap {
			position: fixed;
			top: 3.5rem;
			left: 0;
			bottom: 0;
			z-index: 45;
			width: 15rem;
			transform: translateX(-100%);
			transition: transform 180ms ease;
		}

		.sidebar-wrap--mobile-open {
			transform: translateX(0);
		}

		.sidebar-overlay {
			display: block;
			position: fixed;
			inset: 3.5rem 0 0;
			border: none;
			background: rgba(15, 23, 42, 0.35);
			opacity: 0;
			pointer-events: none;
			transition: opacity 180ms ease;
			z-index: 40;
		}

		.sidebar-overlay--show {
			opacity: 1;
			pointer-events: auto;
		}
	}

	@media (max-width: 640px) {
		.nav-inner {
			padding: 0 1rem;
			gap: 0.75rem;
		}

		.logo-text {
			display: none;
		}
	}
</style>
