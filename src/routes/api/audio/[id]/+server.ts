import { json, type RequestHandler } from '@sveltejs/kit';
import { requireUser } from '$lib/server/auth';
import { AudioService } from '$lib/server/service/audio';
import { toErrorResponse } from '$lib/server/model/errors';

export const GET: RequestHandler = async ({ params }) => {
	try {
		const { buffer, contentType } = await AudioService.streamAudio(params.id!);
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
		const result = await AudioService.deleteAudio(params.id!, user.username);
		return json(result);
	} catch (err) {
		return toErrorResponse(err);
	}
};

export const PATCH: RequestHandler = async ({ params, request, locals }) => {
	try {
		const user = requireUser(locals.user);
		const body = await request.json();
		const audio = await AudioService.updateAudio(params.id!, user.username, {
			name: typeof body.name === 'string' ? body.name : undefined
		});
		return json(audio);
	} catch (err) {
		return toErrorResponse(err);
	}
};
