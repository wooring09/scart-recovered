import { json, type RequestHandler } from '@sveltejs/kit';
import { requireUser } from '$lib/server/auth';
import { ThemeService } from '$lib/server/service/theme';
import { toErrorResponse } from '$lib/server/model/errors';

export const PUT: RequestHandler = async ({ request, params, locals }) => {
	try {
		const user = requireUser(locals.user);
		const { name, styles } = await request.json();
		const theme = await ThemeService.updateTheme(params.id!, user.username, name, styles);
		return json(theme);
	} catch (err) {
		return toErrorResponse(err);
	}
};

export const DELETE: RequestHandler = async ({ params, locals }) => {
	try {
		const user = requireUser(locals.user);
		const result = await ThemeService.deleteTheme(params.id!, user.username);
		return json(result);
	} catch (err) {
		return toErrorResponse(err);
	}
};
