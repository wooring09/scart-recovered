import { json, type RequestHandler } from '@sveltejs/kit';
import { requireAuth } from '$lib/server/auth';
import { toErrorResponse } from '$lib/server/model/errors';

export const GET: RequestHandler = async ({ locals }) => {
	try {
		requireAuth(locals.uid);
		if (!locals.user) {
			return json({ username: null });
		}
		return json(locals.user);
	} catch (err) {
		return toErrorResponse(err);
	}
};
