import type { RequestHandler } from '@sveltejs/kit';
import * as authService from '$lib/server/services/auth';
import { AppError } from '$lib/server/model/errors';

export const POST: RequestHandler = async ({ request, cookies }) => {
	try {
		const body = await request.json();
		const idToken = String(body.idToken ?? '').trim();
		const username = String(body.username ?? '').trim();

		if (!idToken || !username) {
			return new Response(JSON.stringify({ error: 'idToken and username are required' }), {
				status: 400,
				headers: { 'Content-Type': 'application/json' }
			});
		}

		const result = await authService.signupWithUsername(cookies, idToken, username);

		return new Response(
			JSON.stringify({ message: 'successfully signed up', username: result.username }),
			{
				status: 201,
				headers: { 'Content-Type': 'application/json' }
			}
		);
	} catch (error) {
		if (error instanceof AppError) {
			return new Response(JSON.stringify({ error: error.message }), {
				status: error.status,
				headers: { 'Content-Type': 'application/json' }
			});
		}

		console.error('Failed to sign up', error);
		return new Response(JSON.stringify({ error: 'Signup failed' }), {
			status: 400,
			headers: { 'Content-Type': 'application/json' }
		});
	}
};
