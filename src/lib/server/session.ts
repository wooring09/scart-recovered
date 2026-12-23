import { dev } from '$app/environment';
import type { Cookies } from '@sveltejs/kit';
import { getAdminAuth } from './firebase-admin';

export const SESSION_COOKIE_NAME = '__session';
export const SESSION_EXPIRES_MS = 60 * 60 * 24 * 5 * 1000;

export async function createSessionCookie(idToken: string): Promise<string> {
	return getAdminAuth().createSessionCookie(idToken, { expiresIn: SESSION_EXPIRES_MS });
}

export async function verifySessionCookie(sessionCookie: string | undefined): Promise<string | null> {
	if (!sessionCookie) return null;
	try {
		const decoded = await getAdminAuth().verifySessionCookie(sessionCookie, true);
		return decoded.uid;
	} catch {
		return null;
	}
}

export function setSessionCookie(cookies: Cookies, sessionCookie: string) {
	cookies.set(SESSION_COOKIE_NAME, sessionCookie, {
		path: '/',
		httpOnly: true,
		secure: !dev,
		sameSite: 'lax',
		maxAge: SESSION_EXPIRES_MS / 1000
	});
}

export function clearSessionCookie(cookies: Cookies) {
	cookies.delete(SESSION_COOKIE_NAME, { path: '/' });
}
