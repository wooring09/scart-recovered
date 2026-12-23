import * as fuzz from 'fuzzball';
import type { NovelDTO } from '$lib/server/model/novel';
import type { UserDTO } from '$lib/server/model/user';

const CHO = [
	'ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'
];
const JUNG = [
	'ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅘ', 'ㅙ', 'ㅚ', 'ㅛ', 'ㅜ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅠ', 'ㅡ', 'ㅢ', 'ㅣ'
];
const JONG = [
	'', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'
];

function decomposeHangul(char: string): string {
	const code = char.charCodeAt(0);
	if (code < 0xac00 || code > 0xd7a3) return char;
	const sIndex = code - 0xac00;
	const cho = Math.floor(sIndex / (21 * 28));
	const jung = Math.floor((sIndex % (21 * 28)) / 28);
	const jong = sIndex % 28;
	return CHO[cho]! + JUNG[jung]! + JONG[jong]!;
}

function convertWords(input: string): string {
	return input
		.toLowerCase()
		.split('')
		.map((c) => decomposeHangul(c))
		.join('');
}

const WEIGHTS = { base: 0.3, converted: 0.3, additional: 0.4 };

function koreanRatio(query: string, choice: string): number {
	const baseScore = fuzz.partial_ratio(query, choice);
	const convertedQuery = convertWords(query);
	const convertedChoice = convertWords(choice);
	const convertedScore = fuzz.partial_ratio(convertedQuery, convertedChoice);

	let additionalScore = 0;
	if (choice.toUpperCase().startsWith(query.toUpperCase())) additionalScore += 50;
	if (convertedChoice.toUpperCase().startsWith(convertedQuery.toUpperCase())) additionalScore += 50;

	return (
		(baseScore * WEIGHTS.base + convertedScore * WEIGHTS.converted + additionalScore * WEIGHTS.additional) /
		100
	);
}

export class SearchService {
	static searchNovels(
		inputWord: string,
		novels: NovelDTO[],
		skip: number,
		limit: number,
		scoreThreshold = 0.3
	): NovelDTO[] {
		const scored = novels
			.map((novel) => ({ novel, score: koreanRatio(inputWord, novel.title) }))
			.filter((x) => x.score >= scoreThreshold)
			.sort((a, b) => b.score - a.score)
			.map((x) => x.novel);

		if (scored.length <= skip) return [];
		return scored.slice(skip, skip + limit);
	}

	static searchUsers(
		inputWord: string,
		users: UserDTO[],
		skip: number,
		limit: number,
		scoreThreshold = 0.3
	): UserDTO[] {
		const scored = users
			.map((user) => ({ user, score: koreanRatio(inputWord, user.username) }))
			.filter((x) => x.score >= scoreThreshold)
			.sort((a, b) => b.score - a.score)
			.map((x) => x.user);

		if (scored.length <= skip) return [];
		return scored.slice(skip, skip + limit);
	}
}
