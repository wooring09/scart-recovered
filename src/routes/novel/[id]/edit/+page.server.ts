import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { NovelService } from '$lib/server/service/novel';

export const load: PageServerLoad = async ({ params, locals }) => {
	if (!locals.user?.username) {
		redirect(303, '/user/auth/login');
	}
	try {
		const novel = await NovelService.getOwnNovel(params.id!, locals.user.username);
		return { novel };
	} catch (e) {
		const status = (e as { status?: number }).status;
		if (status === 404) error(404, '소설을 찾을 수 없습니다.');
		if (status === 403) error(403, '접근 권한이 없습니다.');
		throw e;
	}
};
