import { writable } from 'svelte/store';

type ToastStatus = 'success' | 'warning' | 'error';

export interface ToastItem {
	id: number;
	status: ToastStatus;
	message: string;
}

const toasts = writable<ToastItem[]>([]);
let nextId = 0;

export function getToasts() {
	return toasts;
}

export function newToast(status: ToastStatus, message: string, ms = 3000) {
	const id = ++nextId;
	toasts.update((list) => [...list, { id, status, message }]);
	if (ms > 0) {
		setTimeout(() => removeToast(id), ms);
	}
}

export function removeToast(id: number) {
	toasts.update((list) => list.filter((t) => t.id !== id));
}
