import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	redirect(308, `/explore?q=${encodeURIComponent(decodeURIComponent(params.input_word!))}`);
};
