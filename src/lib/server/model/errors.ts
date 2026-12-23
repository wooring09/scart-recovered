import { isHttpError } from '@sveltejs/kit';

export class AppError extends Error {
	constructor(
		public status: number,
		message: string,
		public detail?: unknown
	) {
		super(message);
		this.name = 'AppError';
	}
}

export function toErrorResponse(err: unknown): Response {
	if (err instanceof AppError) {
		return new Response(JSON.stringify({ message: err.message, detail: err.detail }), {
			status: err.status,
			headers: { 'Content-Type': 'application/json' }
		});
	}
	if (isHttpError(err)) {
		const message =
			typeof err.body === 'object' && err.body !== null && 'message' in err.body
				? String((err.body as { message: unknown }).message)
				: 'Request failed';
		return new Response(JSON.stringify({ message }), {
			status: err.status,
			headers: { 'Content-Type': 'application/json' }
		});
	}
	console.error(err);
	return new Response(JSON.stringify({ message: 'Internal server error' }), {
		status: 500,
		headers: { 'Content-Type': 'application/json' }
	});
}
