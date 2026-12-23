<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import AuthPanel from '$lib/components/AuthPanel.svelte';
	import {
		createServerSession,
		getCurrentUserProfile,
		signInWithEmail,
		signInWithGoogle
	} from '$lib/client/auth';
	import { newToast } from '$lib/stores/toast';

	let email = $state('');	let password = $state('');
	let loading = $state(false);
	let googleLoading = $state(false);

	function mapAuthError(err: unknown, fallback: string): string {
		if (err && typeof err === 'object' && 'code' in err) {
			const code = String((err as { code: string }).code);
			if (code === 'auth/popup-closed-by-user') return 'Google 로그인이 취소되었습니다.';
			if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
				return '이메일 또는 비밀번호가 올바르지 않습니다.';
			}
		}
		return err instanceof Error ? err.message : fallback;
	}

	async function finishSignIn() {
		await invalidateAll();
		const profile = await getCurrentUserProfile();
		if (!profile.username) {
			goto('/user/auth/complete-profile');
			return;
		}
		goto('/');
	}

	async function submit(e: Event) {
		e.preventDefault();
		loading = true;
		try {
			const idToken = await signInWithEmail(email, password);
			await createServerSession(idToken);
			await finishSignIn();
		} catch (err) {
			newToast('error', mapAuthError(err, '로그인에 실패했습니다.'));
		} finally {
			loading = false;
		}
	}

	async function handleGoogleSignIn() {
		googleLoading = true;
		try {
			const idToken = await signInWithGoogle();
			await createServerSession(idToken);
			await finishSignIn();
		} catch (err) {
			newToast('error', mapAuthError(err, 'Google 로그인에 실패했습니다.'));
		} finally {
			googleLoading = false;
		}
	}
</script>

<svelte:head><title>SCART - 로그인</title></svelte:head>

<AuthPanel
	title="로그인"
	subtitle="Google 또는 이메일로 접속하세요."
	googleLabel="Google로 로그인"
	googleLoading={googleLoading}
	onGoogleSignIn={handleGoogleSignIn}
>
	<form onsubmit={submit}>
		<label class="field">
			<span>이메일</span>
			<input class="input" type="email" bind:value={email} autocomplete="email" required placeholder="이메일" />
		</label>
		<label class="field">
			<span>비밀번호</span>
			<input
				class="input"
				type="password"
				bind:value={password}
				autocomplete="current-password"
				required
				placeholder="비밀번호"
			/>
		</label>
		<button type="submit" class="symbol-btn full" disabled={loading}>이메일로 로그인</button>
	</form>

	{#snippet footer()}
		<a class="text-accent" href="/user/auth/signup">아직 계정이 없나요? 회원가입</a>
	{/snippet}
</AuthPanel>
