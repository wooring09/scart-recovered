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

{#if uid}
	<div class="user-menu-root">
		<button type="button" class="user-trigger" onclick={() => goto(profileHref)}>
			<UserAvatar name={avatarName} imageUrl={avatarUrl} size={32} />
			<span class="username">{displayName}</span>
		</button>
	</div>
{/if}

<style>
	.user-menu-root {
		display: flex;
		align-items: center;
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

	@media (max-width: 600px) {
		.username {
			display: none;
		}
	}
</style>
