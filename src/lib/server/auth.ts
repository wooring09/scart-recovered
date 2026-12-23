import { error } from '@sveltejs/kit';
import { getAdminAuth } from './firebase-admin';
import { UserService } from './service/user';
import type { UserDTO } from './model/user';

export type AuthAccount = {
	uid: string;
	email: string | null;
	displayName: string | null;
	photoURL: string | null;
};

export async function getAuthAccount(uid: string): Promise<AuthAccount> {
	const record = await getAdminAuth().getUser(uid);
	return {
		uid: record.uid,
		email: record.email ?? null,
		displayName: record.displayName ?? null,
		photoURL: record.photoURL ?? null
	};
}

export async function getSessionUser(uid: string | null): Promise<UserDTO | null> {
	if (!uid) return null;
	return UserService.getUserByUid(uid);
}

export function requireAuth(uid: string | null): string {
	if (!uid) error(401, 'Could not validate credentials');
	return uid;
}

export function requireUser(user: UserDTO | null): UserDTO {
	if (!user?.username) error(401, 'Profile not set up');
	return user;
}
