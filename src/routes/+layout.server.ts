import type { LayoutServerLoad } from './$types';
import { getAuthAccount } from '$lib/server/auth';

export const load: LayoutServerLoad = async ({ locals }) => {
	const authAccount = locals.uid ? await getAuthAccount(locals.uid) : null;
	return { user: locals.user, uid: locals.uid, authAccount };
};