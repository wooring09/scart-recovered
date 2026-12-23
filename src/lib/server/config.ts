import { env } from '$env/dynamic/private';

export function getServiceAccount() {
	const json = env.FIREBASE_SERVICE_ACCOUNT;
	if (!json) throw new Error('FIREBASE_SERVICE_ACCOUNT is not set');
	return JSON.parse(json) as { project_id: string };
}

export function getProjectId(): string {
	if (env.FIREBASE_SERVICE_ACCOUNT) {
		return getServiceAccount().project_id;
	}
	const projectId = env.GOOGLE_CLOUD_PROJECT ?? env.GCLOUD_PROJECT;
	if (projectId) return projectId;
	throw new Error('Set FIREBASE_SERVICE_ACCOUNT or GOOGLE_CLOUD_PROJECT');
}

export function getStorageBucket(): string {
	return env.FIREBASE_STORAGE_BUCKET ?? `${getProjectId()}.firebasestorage.app`;
}
