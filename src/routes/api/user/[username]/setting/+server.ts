import { json, type RequestHandler } from '@sveltejs/kit';
import { requireUser } from '$lib/server/auth';
import { UserService } from '$lib/server/service/user';
import { toErrorResponse } from '$lib/server/model/errors';

export const PUT: RequestHandler = async ({ request, params, locals }) => {
	try {
		const user = requireUser(locals.user);
		if (user.username !== params.username) {
			return json({ message: 'Forbidden' }, { status: 403 });
		}
		const body = await request.json();
		await UserService.updateUserSetting(params.username!, body.bio, body.profileImage);
		return json(true);
	} catch (err) {
		return toErrorResponse(err);
	}
};
