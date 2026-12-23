import type { PageServerLoad } from './$types';
import { UserService } from '$lib/server/service/user';
import { NovelService } from '$lib/server/service/novel';
import { error } from '@sveltejs/kit';

export const load: PageServerLoad = async ({ params, locals }) => {
	try {
		const profile = await UserService.getUser(params.target_username!);
		const novels = await NovelService.getNovelsWithUsername(
			params.target_username!,
			locals.user?.username ?? null
		);
		return {
			profile,
			novels,
			isOwner: locals.user?.username === profile.username
		};
	} catch (e) {
		const status = (e as { status?: number }).status;
		if (status === 404) error(404, '사용자를 찾을 수 없습니다.');
		throw e;
	}
};
