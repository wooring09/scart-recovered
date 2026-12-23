import type { Cookies } from '@sveltejs/kit';
import { getAdminAuth } from '$lib/server/firebase-admin';
import { AppError } from '$lib/server/model/errors';
import { UserService } from '$lib/server/service/user';
import { createSessionCookie, setSessionCookie } from '$lib/server/session';

export async function verifyIdToken(idToken: string) {
	return getAdminAuth().verifyIdToken(idToken);
}

export async function establishSession(cookies: Cookies, idToken: string): Promise<void> {
	const sessionCookie = await createSessionCookie(idToken);
	setSessionCookie(cookies, sessionCookie);
}

export async function signupWithUsername(
	cookies: Cookies,
	idToken: string,
	username: string
): Promise<{ username: string }> {
	const trimmed = username.trim();
	if (trimmed.length < 2) {
		throw new AppError(400, 'Username must be at least 2 characters');
	}

	const decoded = await verifyIdToken(idToken);
	const existing = await UserService.getUserByUid(decoded.uid);

	if (existing?.username) {
		await establishSession(cookies, idToken);
		return { username: existing.username };
	}

	const authUser = await getAdminAuth().getUser(decoded.uid);
	const picture =
		authUser.photoURL ??
		(typeof decoded.picture === 'string' ? decoded.picture : '');

	const profile = await UserService.createProfile(
		decoded.uid,
		decoded.email ?? authUser.email ?? '',
		trimmed,
		picture
	);
	await establishSession(cookies, idToken);
	return { username: profile.username };
}