import { json, type RequestHandler } from '@sveltejs/kit';
import { NovelService } from '$lib/server/service/novel';
import { UserService } from '$lib/server/service/user';
import { SearchService } from '$lib/server/service/search';

export const GET: RequestHandler = async ({ url }) => {
	const skip = Number(url.searchParams.get('skip') ?? 0);
	const limit = Number(url.searchParams.get('limit') ?? 10);
	const safeSkip = Number.isFinite(skip) ? Math.max(0, skip) : 0;
	const safeLimit = Number.isFinite(limit) ? Math.min(50, Math.max(1, limit)) : 10;
	const query = url.searchParams.get('q')?.trim() ?? '';
	const type = url.searchParams.get('type') ?? 'novels';

	if (!query) {
		const novels = await NovelService.getPopularPublicNovels(safeSkip, safeLimit);
		return json({
			query: '',
			novels,
			users: [],
			hasMoreNovels: novels.length === safeLimit,
			hasMoreUsers: false
		});
	}

	if (type === 'users') {
		const allUsers = await UserService.getAllUsers();
		const users = SearchService.searchUsers(query, allUsers, safeSkip, safeLimit);
		return json({
			query,
			novels: [],
			users,
			hasMoreNovels: false,
			hasMoreUsers: users.length === safeLimit
		});
	}

	const allNovels = await NovelService.getAllPublicNovels();
	const novels = SearchService.searchNovels(query, allNovels, safeSkip, safeLimit);
	return json({
		query,
		novels,
		users: [],
		hasMoreNovels: novels.length === safeLimit,
		hasMoreUsers: false
	});
};
