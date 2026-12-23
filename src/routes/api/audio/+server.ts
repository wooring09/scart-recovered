import { json, type RequestHandler } from '@sveltejs/kit';
import { requireUser } from '$lib/server/auth';
import { defaultAudioName } from '$lib/editor/audio-utils';
import { AudioService } from '$lib/server/service/audio';
import { toErrorResponse } from '$lib/server/model/errors';

export const GET: RequestHandler = async ({ url, locals }) => {
	try {
		const user = requireUser(locals.user);
		const limit = Math.min(Number(url.searchParams.get('limit') ?? 24) || 24, 48);
		const cursor = url.searchParams.get('cursor');
		const page = await AudioService.getAudiosPage(user.username, limit, cursor);
		return json(page);
	} catch (err) {
		return toErrorResponse(err);
	}
};

export const POST: RequestHandler = async ({ request, locals }) => {
	try {
		const user = requireUser(locals.user);
		const formData = await request.formData();
		const file = formData.get('file') as File | null;
		if (!file) return json({ message: 'No file provided' }, { status: 400 });
		const buffer = Buffer.from(await file.arrayBuffer());
		const audio = await AudioService.createAudio(
			buffer,
			file.type || 'audio/mpeg',
			user.username,
			defaultAudioName(file.name)
		);
		return json(audio);
	} catch (err) {
		return toErrorResponse(err);
	}
};
