import { json, type RequestHandler } from '@sveltejs/kit';
import { requireAuth, requireUser } from '$lib/server/auth';
import { getAdminAuth } from '$lib/server/firebase-admin';
import { UserService } from '$lib/server/service/user';
import { toErrorResponse } from '$lib/server/model/errors';
import { clearSessionCookie } from '$lib/server/session';

export const POST: RequestHandler = async ({ request, locals }) => {
	try {
		const uid = requireAuth(locals.uid);
		if (locals.user?.username) {
			return json({ message: 'Profile already exists' }, { status: 409 });
		}
		const { username, email } = await request.json();
		if (!username || username.length < 2) {
			return json({ message: 'Username must be at least 2 characters' }, { status: 400 });
		}
		const authUser = await getAdminAuth().getUser(uid);
		const profileImage = authUser.photoURL ?? '';
		const user = await UserService.createProfile(
			uid,
			email ?? authUser.email ?? '',
			username,
			profileImage
		);
		return json({ message: 'successfully signed up', username: user.username });
	} catch (err) {
		return toErrorResponse(err);
	}
};

export const DELETE: RequestHandler = async ({ locals, cookies }) => {
	try {
		const uid = requireAuth(locals.uid);
		requireUser(locals.user);
		await UserService.deleteUser(uid);
		clearSessionCookie(cookies);
		return json(true);
	} catch (err) {
		return toErrorResponse(err);
	}
};
