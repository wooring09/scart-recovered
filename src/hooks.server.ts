import type { Handle } from '@sveltejs/kit';
import { getSessionUser } from '$lib/server/auth';
import { SESSION_COOKIE_NAME, verifySessionCookie } from '$lib/server/session';

export const handle: Handle = async ({ event, resolve }) => {
	const sessionCookie = event.cookies.get(SESSION_COOKIE_NAME);
	const uid = await verifySessionCookie(sessionCookie);
	event.locals.uid = uid;
	event.locals.user = await getSessionUser(uid);
	return resolve(event);
};
