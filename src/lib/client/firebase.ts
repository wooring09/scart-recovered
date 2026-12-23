import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';

const firebaseConfig = {
	apiKey: 'AIzaSyApL8XYgma_Q92p81GEH3JDIJwEq9iTLHA',
	authDomain: 'scart-f1b9e.firebaseapp.com',
	projectId: 'scart-f1b9e',
	storageBucket: 'scart-f1b9e.firebasestorage.app',
	messagingSenderId: '569577188719',
	appId: '1:569577188719:web:0b6d6d240c380822358c9a'
};

function getFirebaseApp(): FirebaseApp {
	if (getApps().length) return getApps()[0]!;
	return initializeApp(firebaseConfig);
}

export const firebaseApp = getFirebaseApp();
export const clientAuth: Auth = getAuth(firebaseApp);
