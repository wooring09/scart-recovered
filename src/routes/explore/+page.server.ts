import type { PageServerLoad } from './$types';
import { NovelService } from '$lib/server/service/novel';
import { UserService } from '$lib/server/service/user';
import { SearchService } from '$lib/server/service/search';

export const load: PageServerLoad = async ({ url }) => {
	const query = url.searchParams.get('q')?.trim() ?? '';
	const limit = Number(url.searchParams.get('limit') ?? 10);
	const safeLimit = Number.isFinite(limit) ? Math.min(50, Math.max(1, limit)) : 10;

	if (!query) {
		const novels = await NovelService.getPopularPublicNovels(0, safeLimit);
		return {
			query: '',
			novels,
			users: [],
			limit: safeLimit,
			novelSkip: novels.length,
			userSkip: 0,
			hasMoreNovels: novels.length === safeLimit,
			hasMoreUsers: false
		};
	}

	const allNovels = await NovelService.getAllPublicNovels();
	const allUsers = await UserService.getAllUsers();
	const novels = SearchService.searchNovels(query, allNovels, 0, safeLimit);
	const users = SearchService.searchUsers(query, allUsers, 0, safeLimit);

	return {
		query,
		novels,
		users,
		limit: safeLimit,
		novelSkip: novels.length,
		userSkip: users.length,
		hasMoreNovels: novels.length === safeLimit,
		hasMoreUsers: users.length === safeLimit
	};
};
