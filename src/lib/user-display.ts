export type AuthAccountView = {
	email: string | null;
	displayName: string | null;
	photoURL: string | null;
};

export function resolveDisplayName(
	username: string | undefined | null,
	authAccount: AuthAccountView | null | undefined
): string {
	if (username) return username;
	if (authAccount?.displayName) return authAccount.displayName;
	if (authAccount?.email) return authAccount.email.split('@')[0] ?? '계정';
	return '계정';
}

export function resolveAvatarName(
	username: string | undefined | null,
	authAccount: AuthAccountView | null | undefined
): string {
	return username ?? authAccount?.displayName ?? authAccount?.email ?? 'U';
}

export function resolveAvatarUrl(
	profileImage: string | undefined | null,
	authAccount: AuthAccountView | null | undefined
): string | null {
	if (profileImage?.trim()) return profileImage.trim();
	if (authAccount?.photoURL?.trim()) return authAccount.photoURL.trim();
	return null;
}
