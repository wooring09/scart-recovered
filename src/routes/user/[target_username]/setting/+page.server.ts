import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { UserService } from '$lib/server/service/user';

export const load: PageServerLoad = async ({ params, locals }) => {
	const profile = await UserService.getUser(params.target_username!);
	if (!locals.user || locals.user.username !== profile.username) {
		redirect(303, `/user/${profile.username}`);
	}
	return { profile };
};
