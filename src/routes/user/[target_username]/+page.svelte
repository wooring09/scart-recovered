<script lang="ts">
	import NovelsList from '$lib/components/NovelsList.svelte';
	import UserAvatar from '$lib/components/UserAvatar.svelte';
	import { resolveAvatarUrl } from '$lib/user-display';
	import { goto } from '$app/navigation';

	let { data } = $props();

	const avatarUrl = $derived(resolveAvatarUrl(data.profile.profileImage, null));
</script>

<svelte:head><title>SCART - {data.profile.username}</title></svelte:head>

<div class="profile-page">
	<div class="profile-header">
		<UserAvatar name={data.profile.username} imageUrl={avatarUrl} size={96} />
		<div>
			<h1 class="text-title">{data.profile.username}</h1>
			{#if data.profile.bio}
				<p class="text-secondary">{data.profile.bio}</p>
			{/if}
			{#if data.isOwner}
				<button
					type="button"
					class="invisible-btn profile-settings-btn"
					aria-label="프로필 설정"
					onclick={() => goto(`/user/${data.profile.username}/setting`)}
				>
					<span class="material-symbols-outlined">manage_accounts</span>
				</button>
			{/if}
		</div>
	</div>

	<h2 class="text-primary section-title">{data.profile.username}의 소설</h2>
	<NovelsList novels={data.novels} />
</div>

<style>
	.profile-page {
		padding: 0 24px;
	}

	.profile-header {
		display: flex;
		gap: 1.5rem;
		align-items: center;
		margin-bottom: 2rem;
	}

	.section-title {
		margin-bottom: 1rem;
	}

	.profile-settings-btn {
		margin-top: 0.5rem;
		padding: 0.25rem;
	}

	.profile-settings-btn .material-symbols-outlined {
		font-size: 1.5rem;
	}
</style>
