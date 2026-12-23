<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import UserAvatar from '$lib/components/UserAvatar.svelte';
	import { resolveAvatarUrl } from '$lib/user-display';
	import { newToast } from '$lib/stores/toast';

	let { data } = $props();
	let bio = $state(data.profile.bio);
	let profileImage = $state(data.profile.profileImage);
	let saving = $state(false);

	const previewUrl = $derived(resolveAvatarUrl(profileImage, null));

	async function save() {
		saving = true;
		try {
			const res = await fetch(`/api/user/${data.profile.username}/setting`, {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ bio, profileImage })
			});
			if (!res.ok) throw new Error('failed');
			newToast('success', '프로필이 저장되었습니다.');
			await invalidateAll();
		} catch {
			newToast('error', '저장에 실패했습니다.');
		} finally {
			saving = false;
		}
	}

	async function resign() {
		if (!confirm('정말 계정을 삭제하시겠습니까?')) return;
		const res = await fetch('/api/user/profile', { method: 'DELETE' });
		if (res.ok) {
			newToast('success', '계정이 삭제되었습니다.');
			await invalidateAll();
			goto('/');
		} else {
			newToast('error', '계정 삭제에 실패했습니다.');
		}
	}
</script>

<svelte:head><title>SCART - 프로필 설정</title></svelte:head>

<div class="setting-page">
	<h1 class="text-title">프로필 설정</h1>

	<label class="field">
		<span>소개</span>
		<textarea class="textarea" bind:value={bio} rows="4"></textarea>
	</label>

	<label class="field">
		<span>프로필 이미지</span>
		<div class="profile-preview">
			<UserAvatar name={data.profile.username} imageUrl={previewUrl} size={72} />
		</div>
		<input class="input" bind:value={profileImage} placeholder="이미지 URL (비우면 이니셜 표시)" />
	</label>

	<div class="actions">
		<button class="symbol-btn" type="button" onclick={save} disabled={saving}>저장</button>
		<button class="normal-btn danger" type="button" onclick={resign}>계정 삭제</button>
	</div>
</div>

<style>
	.setting-page {
		max-width: 480px;
		margin: 0 auto;
	}

	.field {
		display: block;
		margin-bottom: 1.25rem;
	}

	.field span {
		display: block;
		margin-bottom: 0.5rem;
		font-weight: 600;
	}

	.profile-preview {
		margin-bottom: 0.75rem;
	}

	.actions {
		display: flex;
		gap: 0.75rem;
		margin-top: 2rem;
	}

	.danger {
		color: var(--error);
	}
</style>
