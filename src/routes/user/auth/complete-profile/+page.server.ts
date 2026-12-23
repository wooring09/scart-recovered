import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { getAdminAuth } from '$lib/server/firebase-admin';

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.uid) {
		redirect(303, '/user/auth/login');
	}
	if (locals.user?.username) {
		redirect(303, `/user/${locals.user.username}`);
	}

	const userRecord = await getAdminAuth().getUser(locals.uid);
	return { email: userRecord.email ?? '' };
};
