import { json, type RequestHandler } from '@sveltejs/kit';
import { requireUser } from '$lib/server/auth';
import { ImageService } from '$lib/server/service/image';
import { toErrorResponse } from '$lib/server/model/errors';

export const GET: RequestHandler = async ({ url, locals }) => {
	try {
		const user = requireUser(locals.user);
		const limit = Math.min(Number(url.searchParams.get('limit') ?? 24) || 24, 48);
		const cursor = url.searchParams.get('cursor');
		const page = await ImageService.getImagesPage(user.username, limit, cursor);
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
		const image = await ImageService.createImage(buffer, file.type || 'application/octet-stream', user.username);
		return json({ imageId: image.imageId, contentType: image.contentType });
	} catch (err) {
		return toErrorResponse(err);
	}
};
