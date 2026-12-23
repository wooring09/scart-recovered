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
	console.error(err);
	return new Response(JSON.stringify({ message: 'Internal server error' }), {
		status: 500,
		headers: { 'Content-Type': 'application/json' }
	});
}
