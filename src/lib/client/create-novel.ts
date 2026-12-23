import { goto } from '$app/navigation';
import { newToast } from '$lib/stores/toast';

export async function createNovelAndEdit(options?: { title?: string }): Promise<boolean> {
	const title = options?.title?.trim() || '새 소설';

	try {
		const res = await fetch('/api/novel', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ title })
		});

		if (res.status === 401) {
			const body = (await res.json().catch(() => null)) as { message?: string } | null;
			if (body?.message === 'Profile not set up') {
				newToast('warning', '프로필을 먼저 설정해주세요.');
				await goto('/user/auth/complete-profile');
				return false;
			}
			newToast('warning', '로그인 후 이용해주세요.');
			await goto('/user/auth/login');
			return false;
		}

		if (!res.ok) {
			const body = (await res.json().catch(() => null)) as { message?: string } | null;
			throw new Error(body?.message || 'failed');
		}

		const novel = await res.json();
		await goto(`/novel/${novel.novelId}/edit`);
		return true;
	} catch {
		newToast('error', '소설 생성에 실패했습니다.');
		return false;
	}
}
