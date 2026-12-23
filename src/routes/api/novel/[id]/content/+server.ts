import { json, type RequestHandler } from '@sveltejs/kit';
import { requireUser } from '$lib/server/auth';
import { NovelService } from '$lib/server/service/novel';
import { toErrorResponse } from '$lib/server/model/errors';
import type { Visibility } from '$lib/server/model/novel';

export const PUT: RequestHandler = async ({ request, params, locals }) => {
	try {
		const user = requireUser(locals.user);
		const body = await request.json();
		const { contentJson, title, authorName, visibility, coverImage } = body;
		if (!contentJson || typeof contentJson !== 'object') {
			return json({ message: 'contentJson is required' }, { status: 400 });
		}
		const novel = await NovelService.updateNovelContent(params.id!, contentJson, user.username, {
			title,
			authorName,
			visibility: visibility as Visibility | undefined,
			coverImage
		});
		return json(novel);
	} catch (err) {
		return toErrorResponse(err);
	}
};
