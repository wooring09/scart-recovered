export function isFirestoreIndexError(err: unknown): boolean {
	if (!err || typeof err !== 'object') return false;
	const code = (err as { code?: number }).code;
	const message = (err as { message?: string }).message ?? '';
	return code === 9 || message.includes('requires an index');
}
