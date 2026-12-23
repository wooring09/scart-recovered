import {
	createUserWithEmailAndPassword,
	GoogleAuthProvider,
	signInWithEmailAndPassword,
	signInWithPopup,
	signOut,
	type UserCredential
} from 'firebase/auth';
import { clientAuth } from './firebase';

const googleProvider = new GoogleAuthProvider();

async function getIdToken(credential: UserCredential): Promise<string> {
	const idToken = await credential.user.getIdToken();
	if (!idToken) throw new Error('Failed to obtain ID token');
	return idToken;
}

export async function signInWithEmail(email: string, password: string): Promise<string> {
	const credential = await signInWithEmailAndPassword(clientAuth, email, password);
	return getIdToken(credential);
}

export async function signUpWithEmail(email: string, password: string): Promise<string> {
	const credential = await createUserWithEmailAndPassword(clientAuth, email, password);
	return getIdToken(credential);
}

export async function signInWithGoogle(): Promise<string> {
	const credential = await signInWithPopup(clientAuth, googleProvider);
	return getIdToken(credential);
}

export async function createServerSession(idToken: string): Promise<void> {
	const res = await fetch('/api/auth/session', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ idToken })
	});

	if (!res.ok) {
		const data = await res.json().catch(() => ({}));
		throw new Error(data.error ?? 'Session creation failed');
	}
}

export async function signupOnServer(idToken: string, username: string): Promise<{ username: string }> {
	const res = await fetch('/api/auth/signup', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ idToken, username })
	});

	const data = await res.json().catch(() => ({}));
	if (!res.ok) {
		throw new Error(data.error ?? 'Signup failed');
	}

	return { username: data.username };
}

export async function getCurrentUserProfile(): Promise<{ username: string | null }> {
	const res = await fetch('/api/user');
	if (!res.ok) {
		return { username: null };
	}

	const data = await res.json().catch(() => ({}));
	return { username: data.username ?? null };
}

export async function signOutFromClient(): Promise<void> {
	await signOut(clientAuth);
}
