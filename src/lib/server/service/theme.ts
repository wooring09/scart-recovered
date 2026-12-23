import { Timestamp } from 'firebase-admin/firestore';
import { getDb } from '$lib/server/firebase-admin';
import { AppError } from '$lib/server/model/errors';
import { type EditorThemeDoc, type EditorThemeDTO, themeFromDoc } from '$lib/server/model/theme';
import type { ThemeStyles } from '$lib/editor/types';

const COLLECTION = 'editor_themes';

export class ThemeService {
	static async listThemes(username: string): Promise<EditorThemeDTO[]> {
		const snap = await getDb().collection(COLLECTION).where('ownerUsername', '==', username).get();
		return snap.docs
			.map((d) => themeFromDoc(d.id, d.data() as EditorThemeDoc))
			.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
	}

	static async getThemesByIds(ids: string[]): Promise<EditorThemeDTO[]> {
		if (ids.length === 0) return [];
		const unique = [...new Set(ids)];
		const snaps = await Promise.all(unique.map((id) => getDb().collection(COLLECTION).doc(id).get()));
		return snaps
			.filter((s) => s.exists)
			.map((s) => themeFromDoc(s.id, s.data() as EditorThemeDoc));
	}

	static async createTheme(username: string, name: string, styles: ThemeStyles): Promise<EditorThemeDTO> {
		const now = Timestamp.now();
		const doc: EditorThemeDoc = {
			ownerUsername: username,
			name: name.trim() || '새 테마',
			styles: styles ?? {},
			createdAt: now,
			updatedAt: now
		};
		const ref = await getDb().collection(COLLECTION).add(doc);
		return themeFromDoc(ref.id, doc);
	}

	static async updateTheme(
		themeId: string,
		username: string,
		name?: string,
		styles?: ThemeStyles
	): Promise<EditorThemeDTO> {
		const ref = getDb().collection(COLLECTION).doc(themeId);
		const snap = await ref.get();
		if (!snap.exists) throw new AppError(404, 'Theme does not exist.');
		const data = snap.data() as EditorThemeDoc;
		if (data.ownerUsername !== username) throw new AppError(401, 'No access to update theme.');

		const updates: Record<string, unknown> = { updatedAt: Timestamp.now() };
		if (name !== undefined) updates.name = name.trim() || data.name;
		if (styles !== undefined) updates.styles = styles;
		await ref.update(updates);
		const updated = await ref.get();
		return themeFromDoc(updated.id, updated.data() as EditorThemeDoc);
	}

	static async deleteTheme(themeId: string, username: string): Promise<{ message: string }> {
		const ref = getDb().collection(COLLECTION).doc(themeId);
		const snap = await ref.get();
		if (!snap.exists) throw new AppError(404, 'Theme does not exist.');
		const data = snap.data() as EditorThemeDoc;
		if (data.ownerUsername !== username) throw new AppError(401, 'No access to delete theme.');
		await ref.delete();
		return { message: 'Successfully deleted.' };
	}
}
