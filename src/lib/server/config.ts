import { env } from '$env/dynamic/private';

export function getServiceAccount() {
	const json = env.FIREBASE_SERVICE_ACCOUNT;
	if (!json) throw new Error('FIREBASE_SERVICE_ACCOUNT is not set');
	return JSON.parse(json) as { project_id: string };
}

export function getProjectId(): string {
	return getServiceAccount().project_id;
}

export function getStorageBucket(): string {
	return env.FIREBASE_STORAGE_BUCKET ?? `${getProjectId()}.firebasestorage.app`;
}
