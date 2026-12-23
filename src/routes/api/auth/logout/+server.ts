import { json, type RequestHandler } from '@sveltejs/kit';
import { getAdminAuth } from '$lib/server/firebase-admin';
import {
	SESSION_COOKIE_NAME,
	clearSessionCookie,
	verifySessionCookie
} from '$lib/server/session';

export const POST: RequestHandler = async ({ cookies }) => {
	const session = cookies.get(SESSION_COOKIE_NAME);
	if (session) {
		try {
			const uid = await verifySessionCookie(session);
			if (uid) {
				await getAdminAuth().revokeRefreshTokens(uid);
			}
		} catch {
			// ignore invalid session
		}
	}
	clearSessionCookie(cookies);
	return json(true);
};
