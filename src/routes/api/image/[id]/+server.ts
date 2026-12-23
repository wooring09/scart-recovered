import { type RequestHandler } from '@sveltejs/kit';
import { requireUser } from '$lib/server/auth';
import { ImageService } from '$lib/server/service/image';
import { toErrorResponse } from '$lib/server/model/errors';

export const GET: RequestHandler = async ({ params }) => {
	try {
		const { buffer, contentType } = await ImageService.streamImage(params.id!);
		return new Response(new Uint8Array(buffer), {
			headers: {
				'Content-Type': contentType,
				'Cache-Control': 'public, max-age=3600'
			}
		});
	} catch (err) {
		return toErrorResponse(err);
	}
};

export const DELETE: RequestHandler = async ({ params, locals }) => {
	try {
		const user = requireUser(locals.user);
		const result = await ImageService.deleteImage(params.id!, user.username);
		return new Response(JSON.stringify(result), {
			headers: { 'Content-Type': 'application/json' }
		});
	} catch (err) {
		return toErrorResponse(err);
	}
};
