<script lang="ts">
	import type { UserDTO } from '$lib/server/model/user';
	import { resolveAvatarUrl } from '$lib/user-display';
	import UserAvatar from '$lib/components/UserAvatar.svelte';
	import { goto } from '$app/navigation';

	let { user }: { user: UserDTO } = $props();

	const avatarUrl = $derived(resolveAvatarUrl(user.profileImage, null));
</script>

<article class="card card--user">
	<button class="card__click" type="button" aria-label="{user.username} 프로필" onclick={() => goto(`/user/${user.username}`)}></button>
	<div class="avatar-wrap">
		<UserAvatar name={user.username} imageUrl={avatarUrl} size={64} />
	</div>
	<h3 class="card__title">{user.username}</h3>
	{#if user.bio}
		<p class="card__bio">{user.bio}</p>
	{/if}
</article>

<style>
	.card--user {
		position: relative;
		padding: 16px;
		background: var(--bg-secondary);
		border: 1px solid var(--border-color);
		border-radius: 16px;
		text-align: center;
	}

	.card__click {
		position: absolute;
		inset: 0;
		background: none;
		border: none;
		cursor: pointer;
	}

	.avatar-wrap {
		display: flex;
		justify-content: center;
		margin: 0 auto 8px;
	}

	.card__title {
		margin: 0;
		font-weight: 700;
	}

	.card__bio {
		margin: 8px 0 0;
		font-size: 13px;
		color: var(--text-muted);
	}
</style>
