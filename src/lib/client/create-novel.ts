import { goto } from '$app/navigation';
import { newToast } from '$lib/stores/toast';

const DEFAULT_TITLE = '새 소설';

export async function createNovelAndEdit(title = DEFAULT_TITLE): Promise<boolean> {
	try {
		const res = await fetch('/api/novel', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ title })
		});

		if (res.status === 401) {
			newToast('warning', '로그인 후 이용해주세요.');
			await goto('/user/auth/login');
			return false;
		}

		if (!res.ok) throw new Error('failed');

		const novel = await res.json();
		await goto(`/novel/${novel.novelId}/edit`);
		return true;
	} catch {
		newToast('error', '소설 생성에 실패했습니다.');
		return false;
	}
}
