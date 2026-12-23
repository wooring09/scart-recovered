<script lang="ts">
	import type { UserDTO } from '$lib/server/model/user';
	import type { AuthAccountView } from '$lib/user-display';
	import {
		resolveAvatarName,
		resolveAvatarUrl,
		resolveDisplayName
	} from '$lib/user-display';
	import UserAvatar from '$lib/components/UserAvatar.svelte';
	import { goto } from '$app/navigation';

	let {
		user = null,
		uid = null,
		authAccount = null
	}: {
		user?: UserDTO | null;
		uid?: string | null;
		authAccount?: AuthAccountView | null;
	} = $props();

	const displayName = $derived(resolveDisplayName(user?.username, authAccount));
	const avatarName = $derived(resolveAvatarName(user?.username, authAccount));
	const avatarUrl = $derived(resolveAvatarUrl(user?.profileImage, authAccount));
	const profileHref = $derived(
		user?.username ? `/user/${user.username}` : '/user/auth/complete-profile'
	);
</script>

<div class="user-menu-root">
	{#if uid}
		<button type="button" class="user-trigger" onclick={() => goto(profileHref)}>
			<UserAvatar name={avatarName} imageUrl={avatarUrl} size={32} />
			<span class="username">{displayName}</span>
		</button>
	{:else}
		<button type="button" class="login-btn" onclick={() => goto('/user/auth/login')}>
			로그인
		</button>
	{/if}
</div>

<style>
	.user-menu-root {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		flex-shrink: 0;
		min-width: 0;
	}

	.user-trigger {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		cursor: pointer;
		padding: 0.125rem 0.625rem 0.125rem 0.125rem;
		border-radius: 9999px;
		border: none;
		background: transparent;
	}

	.user-trigger:hover {
		background: var(--bg-tertiary);
	}

	.username {
		font-weight: 700;
		max-width: 12rem;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		color: var(--text-primary);
	}

	.login-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		height: 2.25rem;
		padding: 0 0.875rem;
		border: 1px solid var(--border-color);
		border-radius: 9999px;
		background: transparent;
		color: var(--text-primary);
		font-size: 0.875rem;
		font-weight: 700;
		cursor: pointer;
		white-space: nowrap;
	}

	.login-btn:hover {
		background: var(--bg-tertiary);
	}

	@media (max-width: 600px) {
		.username {
			display: none;
		}
	}
</style>
