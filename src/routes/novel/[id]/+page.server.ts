import type { PageServerLoad } from './$types';
import { NovelService } from '$lib/server/service/novel';
import { ThemeService } from '$lib/server/service/theme';
import { collectThemeIds } from '$lib/editor/active-scene';
import { error } from '@sveltejs/kit';

export const load: PageServerLoad = async ({ params, locals }) => {
	try {
		const novel = await NovelService.getAccessedNovel(params.id!, locals.user?.username ?? null);
		const themes = await ThemeService.getThemesByIds(collectThemeIds(novel.contentJson));
		return {
			novel,
			themes,
			isOwner: locals.user?.username === novel.writerUsername
		};
	} catch (e) {
		const status = (e as { status?: number }).status;
		if (status === 401) error(401, '접근 권한이 없습니다.');
		if (status === 404) error(404, '소설을 찾을 수 없습니다.');
		throw e;
	}
};
