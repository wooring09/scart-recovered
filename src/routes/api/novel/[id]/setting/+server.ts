import { json, type RequestHandler } from '@sveltejs/kit';
import { requireUser } from '$lib/server/auth';
import { NovelService } from '$lib/server/service/novel';
import { toErrorResponse } from '$lib/server/model/errors';
import type { Visibility } from '$lib/server/model/novel';

export const PUT: RequestHandler = async ({ request, params, locals }) => {
	try {
		const user = requireUser(locals.user);
		const body = await request.json();
		const novel = await NovelService.updateNovelSetting(
			params.id!,
			body.visibility as Visibility | undefined,
			body.title,
			body.coverImage,
			user.username
		);
		return json(novel);
	} catch (err) {
		return toErrorResponse(err);
	}
};
