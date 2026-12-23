<script lang="ts">
	import { page } from '$app/state';
	import type { UserDTO } from '$lib/server/model/user';
	import { goto, invalidateAll } from '$app/navigation';
	import { signOutFromClient } from '$lib/client/auth';
	import { createNovelAndEdit } from '$lib/client/create-novel';

	let {
		user = null,
		uid = null,
		collapsed = false,
		onNavigate
	}: {
		user?: UserDTO | null;
		uid?: string | null;
		collapsed?: boolean;
		onNavigate?: () => void;
	} = $props();

	type NavItem = {
		href: string;
		label: string;
		icon: string;
		match: (path: string) => boolean;
	};

	const pathname = $derived(page.url.pathname);
	let creatingNovel = $state(false);

	const pageItems = $derived.by((): NavItem[] => {
		const items: NavItem[] = [
			{ href: '/', label: '홈', icon: 'home', match: (path) => path === '/' },
			{
				href: '/explore',
				label: '탐색',
				icon: 'travel_explore',
				match: (path) => path === '/explore' || path === '/novel'
			}
		];

		const novelMatch = pathname.match(/^\/novel\/([^/]+)(?:\/edit)?$/);
		const novelId = novelMatch?.[1];
		if (novelId && novelId !== 'create' && novelId !== 'search') {
			items.push(
				{
					href: `/novel/${novelId}`,
					label: '소설 읽기',
					icon: 'menu_book',
					match: (path) => path === `/novel/${novelId}`
				},
				{
					href: `/novel/${novelId}/edit`,
					label: '소설 편집',
					icon: 'edit',
					match: (path) => path === `/novel/${novelId}/edit`
				}
			);
		}

		if (user?.username) {
			items.push(
				{
					href: `/user/${user.username}`,
					label: '내 프로필',
					icon: 'person',
					match: (path) => path === `/user/${user.username}`
				},
				{
					href: `/user/${user.username}/setting`,
					label: '프로필 설정',
					icon: 'manage_accounts',
					match: (path) => path === `/user/${user.username}/setting`
				}
			);
		} else if (uid) {
			items.push({
				href: '/user/auth/complete-profile',
				label: '프로필 완료',
				icon: 'person_add',
				match: (path) => path === '/user/auth/complete-profile'
			});
		} else {
			items.push(
				{
					href: '/user/auth/login',
					label: '로그인',
					icon: 'login',
					match: (path) => path === '/user/auth/login'
				},
				{
					href: '/user/auth/signup',
					label: '회원가입',
					icon: 'app_registration',
					match: (path) => path === '/user/auth/signup'
				}
			);
		}

		return items;
	});

	function handleNavigate() {
		onNavigate?.();
	}

	async function handleCreateNovel() {
		if (creatingNovel) return;
		creatingNovel = true;
		try {
			await createNovelAndEdit();
			handleNavigate();
		} finally {
			creatingNovel = false;
		}
	}
</script>

<nav class="sidebar" class:sidebar--collapsed={collapsed} aria-label="사이트 탐색">
	<div class="sidebar__section">
		<div class="sidebar__section-label">도구</div>
		<div class="sidebar__nav">
			<button
				type="button"
				class="sidebar__link"
				disabled={creatingNovel}
				onclick={handleCreateNovel}
			>
				<span class="material-symbols-outlined sidebar__link-icon" aria-hidden="true">edit_square</span>
				<span class="sidebar__link-label">{creatingNovel ? '생성 중…' : '새 소설'}</span>
			</button>
		</div>
	</div>

	<div class="sidebar__section">
		<div class="sidebar__section-label">페이지</div>
		<div class="sidebar__nav">
			{#each pageItems as item (item.href)}
				<a
					href={item.href}
					class="sidebar__link"
					class:sidebar__link--active={item.match(pathname)}
					onclick={handleNavigate}
				>
					<span class="material-symbols-outlined sidebar__link-icon" aria-hidden="true">{item.icon}</span>
					<span class="sidebar__link-label">{item.label}</span>
				</a>
			{/each}
		</div>
	</div>

	{#if uid}
		<div class="sidebar__footer">
			<button
				type="button"
				class="sidebar__logout"
				onclick={async () => {
					await fetch('/api/auth/logout', { method: 'POST' });
					await signOutFromClient().catch(() => undefined);
					await invalidateAll();
					onNavigate?.();
					goto('/');
				}}
			>
				<span class="material-symbols-outlined" aria-hidden="true">logout</span>
				<span class="sidebar__logout-label">로그아웃</span>
			</button>
		</div>
	{/if}
</nav>

<style>
	.sidebar {
		width: 15rem;
		flex-shrink: 0;
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
		padding: 1rem 0.75rem;
		background: var(--bg-secondary);
		border-right: 1px solid var(--border-color);
		min-height: 100%;
		overflow: hidden;
		transition: width 180ms ease, padding 180ms ease;
	}

	.sidebar--collapsed {
		width: 4.25rem;
		padding: 1rem 0.375rem;
		align-items: center;
	}

	.sidebar--collapsed .sidebar__section {
		width: 100%;
	}

	.sidebar--collapsed .sidebar__nav {
		justify-items: center;
	}

	.sidebar--collapsed .sidebar__link,
	.sidebar--collapsed .sidebar__logout {
		justify-content: center;
		align-items: center;
		width: 2.5rem;
		height: 2.5rem;
		min-width: 2.5rem;
		max-width: 2.5rem;
		padding: 0;
		margin-inline: auto;
		gap: 0;
	}

	.sidebar--collapsed .sidebar__link-label,
	.sidebar--collapsed .sidebar__logout-label {
		display: none;
	}

	.sidebar__section-label {
		padding: 0 0.625rem;
		margin-bottom: 0.5rem;
		font-size: 0.75rem;
		font-weight: 700;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: var(--text-muted);
		white-space: nowrap;
		overflow: hidden;
		transition: opacity 100ms ease, max-height 180ms ease, margin 180ms ease;
		max-height: 2rem;
	}

	.sidebar--collapsed .sidebar__section-label {
		display: none;
	}

	.sidebar__link-label,
	.sidebar__logout-label {
		white-space: nowrap;
		overflow: hidden;
		flex: 1 1 auto;
		min-width: 0;
	}

	.sidebar--collapsed .sidebar__footer {
		width: 100%;
		display: flex;
		justify-content: center;
	}

	.sidebar__nav {
		display: grid;
		gap: 0.25rem;
	}

	.sidebar__link {
		display: flex;
		align-items: center;
		gap: 0.625rem;
		padding: 0.625rem 0.75rem;
		border-radius: 0.625rem;
		border: none;
		background: transparent;
		width: 100%;
		text-align: start;
		color: var(--text-secondary);
		text-decoration: none;
		font-size: 0.9375rem;
		font-weight: 600;
		cursor: pointer;
		transition: background-color 120ms ease, color 120ms ease;
	}

	.sidebar__link:disabled {
		opacity: 0.6;
		cursor: wait;
	}

	.sidebar__link:hover {
		background: rgba(150, 89, 255, 0.06);
		color: var(--text-primary);
	}

	.sidebar__link--active {
		background: rgba(150, 89, 255, 0.1);
		color: var(--symbol-color);
	}

	.sidebar__link-icon {
		font-size: 1.25rem;
		line-height: 1;
		flex-shrink: 0;
	}

	.sidebar__link--active .sidebar__link-icon {
		color: var(--symbol-color);
	}

	.sidebar__footer {
		margin-top: auto;
		padding-top: 0.75rem;
		border-top: 1px solid var(--border-color);
	}

	.sidebar__logout {
		display: flex;
		align-items: center;
		gap: 0.625rem;
		width: 100%;
		padding: 0.625rem 0.75rem;
		border: none;
		border-radius: 0.625rem;
		background: transparent;
		color: var(--error);
		font-size: 0.875rem;
		font-weight: 600;
		cursor: pointer;
	}

	.sidebar__logout:hover {
		background: rgba(239, 68, 68, 0.06);
	}

	.sidebar__logout .material-symbols-outlined {
		font-size: 1.25rem;
		line-height: 1;
	}
</style>
