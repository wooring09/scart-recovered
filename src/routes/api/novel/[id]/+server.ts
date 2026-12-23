import { json, type RequestHandler } from '@sveltejs/kit';
import { requireUser } from '$lib/server/auth';
import { NovelService } from '$lib/server/service/novel';
import { toErrorResponse } from '$lib/server/model/errors';

export const GET: RequestHandler = async ({ params, url, locals }) => {
	try {
		const mode = url.searchParams.get('mode');
		if (mode === 'own') {
			const user = requireUser(locals.user);
			const novel = await NovelService.getOwnNovel(params.id!, user.username);
			return json(novel);
		}
		const novel = await NovelService.getAccessedNovel(params.id!, locals.user?.username ?? null);
		return json(novel);
	} catch (err) {
		return toErrorResponse(err);
	}
};

export const DELETE: RequestHandler = async ({ params, locals }) => {
	try {
		const user = requireUser(locals.user);
		const result = await NovelService.deleteNovel(params.id!, user.username);
		return json(result);
	} catch (err) {
		return toErrorResponse(err);
	}
};
