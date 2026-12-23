<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import { newToast } from '$lib/stores/toast';

	let { data } = $props();
	let username = $state('');
	let loading = $state(false);

	async function submit(e: Event) {
		e.preventDefault();
		loading = true;
		try {
			const res = await fetch('/api/user/profile', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ username, email: data.email })
			});
			const body = await res.json().catch(() => ({}));
			if (!res.ok) {
				throw new Error(body.message ?? 'Profile setup failed');
			}
			await invalidateAll();
			goto(`/user/${username}`);
		} catch (err) {
			newToast('error', err instanceof Error ? err.message : '프로필 등록에 실패했습니다.');
		} finally {
			loading = false;
		}
	}
</script>

<svelte:head><title>SCART - 사용자 이름 설정</title></svelte:head>

<div class="auth-wrap">
	<h1 class="text-title">사용자 이름 설정</h1>
	<p class="text-secondary">Google 계정 연동이 완료되었습니다. 프로필 URL에 사용할 이름을 정해 주세요.</p>

	<form onsubmit={submit}>
		<label class="field">
			<span>사용자 이름</span>
			<input class="input" bind:value={username} required minlength="2" placeholder="username" />
		</label>
		<button type="submit" class="symbol-btn full" disabled={loading}>완료</button>
	</form>
</div>

<style>
	.auth-wrap {
		max-width: 420px;
		margin: 48px auto;
	}

	.field {
		display: block;
		margin-bottom: 12px;
	}

	.field span {
		display: block;
		margin-bottom: 6px;
	}

	.full {
		width: 100%;
		margin-top: 6px;
	}
</style>
