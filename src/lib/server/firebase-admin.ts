import { getApps, initializeApp, cert, applicationDefault, type App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import { env } from '$env/dynamic/private';
import { getProjectId, getStorageBucket } from './config';

let app: App | undefined;

function initAdmin(): App {
	if (getApps().length) return getApps()[0]!;

	const serviceAccountJson = env.FIREBASE_SERVICE_ACCOUNT;
	if (serviceAccountJson) {
		const serviceAccount = JSON.parse(serviceAccountJson);
		app = initializeApp({
			credential: cert(serviceAccount),
			projectId: getProjectId(),
			storageBucket: getStorageBucket()
		});
	} else {
		app = initializeApp({
			credential: applicationDefault(),
			projectId: getProjectId(),
			storageBucket: getStorageBucket()
		});
	}

	return app;
}

export function getAdminApp(): App {
	return app ?? initAdmin();
}

export function getAdminAuth() {
	return getAuth(getAdminApp());
}

export function getDb() {
	return getFirestore(getAdminApp());
}

export function getBucket() {
	return getStorage(getAdminApp()).bucket(getStorageBucket());
}
