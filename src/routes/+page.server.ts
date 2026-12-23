import type { PageServerLoad } from './$types';
import { NovelService } from '$lib/server/service/novel';
import { isFirestoreIndexError } from '$lib/server/firestore-error';

export const load: PageServerLoad = async () => {
	try {
		const [coverCards, novels] = await Promise.all([
			NovelService.getNovelCoverCards(28),
			NovelService.getPopularPublicNovels(0, 8)
		]);
		return { coverCards, novels };
	} catch (err) {
		if (isFirestoreIndexError(err)) {
			return { coverCards: Array<string | null>(28).fill(null), novels: [] };
		}
		throw err;
	}
};
