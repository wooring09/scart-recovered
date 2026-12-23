import type { RequestHandler } from '@sveltejs/kit';
import * as authService from '$lib/server/services/auth';

export const POST: RequestHandler = async ({ request, cookies }) => {
	try {
		const body = await request.json();
		const idToken = String(body.idToken ?? '').trim();

		if (!idToken) {
			return new Response(JSON.stringify({ error: 'idToken is required' }), {
				status: 400,
				headers: { 'Content-Type': 'application/json' }
			});
		}

		await authService.establishSession(cookies, idToken);

		return new Response(JSON.stringify({ message: 'successfully signed in' }), {
			status: 200,
			headers: { 'Content-Type': 'application/json' }
		});
	} catch (error) {
		console.error('Failed to create session', error);
		return new Response(JSON.stringify({ error: 'Session creation failed' }), {
			status: 401,
			headers: { 'Content-Type': 'application/json' }
		});
	}
};
