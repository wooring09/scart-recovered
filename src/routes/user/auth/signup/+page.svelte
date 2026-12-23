<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import AuthPanel from '$lib/components/AuthPanel.svelte';
	import {
		createServerSession,
		getCurrentUserProfile,
		signInWithGoogle,
		signUpWithEmail,
		signupOnServer
	} from '$lib/client/auth';
	import { newToast } from '$lib/stores/toast';

	let email = $state('');	let password = $state('');
	let username = $state('');
	let loading = $state(false);
	let googleLoading = $state(false);

	function mapAuthError(err: unknown, fallback: string): string {
		if (err && typeof err === 'object' && 'code' in err) {
			const code = String((err as { code: string }).code);
			if (code === 'auth/popup-closed-by-user') return 'Google 로그인이 취소되었습니다.';
			if (code === 'auth/email-already-in-use') return '이미 사용 중인 이메일입니다.';
			if (code === 'auth/weak-password') return '비밀번호는 6자 이상이어야 합니다.';
		}
		return err instanceof Error ? err.message : fallback;
	}

	async function finishGoogleSignIn() {
		await invalidateAll();
		const profile = await getCurrentUserProfile();
		if (!profile.username) {
			goto('/user/auth/complete-profile');
			return;
		}
		goto(`/user/${profile.username}`);
	}

	async function submit(e: Event) {
		e.preventDefault();
		if (password.length < 6) {
			newToast('error', '비밀번호는 6자 이상이어야 합니다.');
			return;
		}
		if (username.trim().length < 2) {
			newToast('error', '사용자 이름은 2자 이상이어야 합니다.');
			return;
		}

		loading = true;
		try {
			const idToken = await signUpWithEmail(email, password);
			const result = await signupOnServer(idToken, username.trim());
			await invalidateAll();
			goto(`/user/${result.username}`);
		} catch (err) {
			newToast('error', mapAuthError(err, '회원가입에 실패했습니다.'));
		} finally {
			loading = false;
		}
	}

	async function handleGoogleSignIn() {
		googleLoading = true;
		try {
			const idToken = await signInWithGoogle();
			await createServerSession(idToken);
			await finishGoogleSignIn();
		} catch (err) {
			newToast('error', mapAuthError(err, 'Google 가입에 실패했습니다.'));
		} finally {
			googleLoading = false;
		}
	}
</script>

<svelte:head><title>SCART - 회원가입</title></svelte:head>

<AuthPanel
	title="회원가입"
	subtitle="Google 또는 이메일로 새 계정을 만드세요."
	googleLabel="Google로 가입"
	googleLoading={googleLoading}
	onGoogleSignIn={handleGoogleSignIn}
>
	<form onsubmit={submit}>
		<label class="field">
			<span>이메일</span>
			<input class="input" type="email" bind:value={email} required placeholder="이메일" />
		</label>
		<label class="field">
			<span>비밀번호</span>
			<input class="input" type="password" bind:value={password} required minlength="6" placeholder="6자 이상" />
		</label>
		<label class="field">
			<span>사용자 이름</span>
			<input class="input" bind:value={username} required minlength="2" placeholder="username" />
		</label>
		<button type="submit" class="symbol-btn full" disabled={loading}>이메일로 가입</button>
	</form>

	{#snippet footer()}
		<a class="text-accent" href="/user/auth/login">이미 계정이 있나요? 로그인</a>
	{/snippet}
</AuthPanel>
