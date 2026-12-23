import { json, type RequestHandler } from '@sveltejs/kit';
import { requireUser } from '$lib/server/auth';
import { ThemeService } from '$lib/server/service/theme';
import { toErrorResponse } from '$lib/server/model/errors';

export const GET: RequestHandler = async ({ locals }) => {
	try {
		const user = requireUser(locals.user);
		const themes = await ThemeService.listThemes(user.username);
		return json(themes);
	} catch (err) {
		return toErrorResponse(err);
	}
};

export const POST: RequestHandler = async ({ request, locals }) => {
	try {
		const user = requireUser(locals.user);
		const { name, styles } = await request.json();
		const theme = await ThemeService.createTheme(user.username, name ?? '새 테마', styles ?? {});
		return json(theme);
	} catch (err) {
		return toErrorResponse(err);
	}
};
