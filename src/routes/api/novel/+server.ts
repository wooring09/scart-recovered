import { json, type RequestHandler } from '@sveltejs/kit';
import { requireUser } from '$lib/server/auth';
import { NovelService } from '$lib/server/service/novel';
import { toErrorResponse } from '$lib/server/model/errors';

export const POST: RequestHandler = async ({ request, locals }) => {
	try {
		const user = requireUser(locals.user);
		const { title, coverImage } = await request.json();
		const novel = await NovelService.createNovel(title, coverImage, user.username);
		return json(novel);
	} catch (err) {
		return toErrorResponse(err);
	}
};
