import { goto } from '$app/navigation';

const ZOOM_MS = 700;
const BLACK_FADE_MS = 400;
const ENTER_FLAG = 'novel-enter-transition';
const EXIT_FLAG = 'novel-exit-transition';

let exitInProgress = false;
let exitAnimationActive = false;

function extractNovelId(href: string): string | null {
	return href.match(/\/novel\/([^/]+)/)?.[1] ?? null;
}

function applyZoomVars(card: HTMLElement, rect: DOMRect) {
	const cardCx = rect.left + rect.width / 2;
	const cardCy = rect.top + rect.height / 2;
	const viewW = window.innerWidth;
	const viewH = window.innerHeight;
	const dx = Math.round(viewW / 2 - cardCx);
	const dy = Math.round(viewH / 2 - cardCy);
	const coverScale = Math.min(viewW / rect.width, viewH / rect.height);

	card.style.setProperty('--start-top', `${rect.top}px`);
	card.style.setProperty('--start-left', `${rect.left}px`);
	card.style.setProperty('--start-width', `${rect.width}px`);
	card.style.setProperty('--start-height', `${rect.height}px`);
	card.style.setProperty('--dx', `${dx}px`);
	card.style.setProperty('--dy', `${dy}px`);
	card.style.setProperty('--scale', coverScale.toFixed(4));
}

function clearZoomStyles(card: HTMLElement) {
	card.classList.remove('is-zooming', 'is-zooming-active');
	for (const prop of [
		'--start-top',
		'--start-left',
		'--start-width',
		'--start-height',
		'--dx',
		'--dy',
		'--scale'
	]) {
		card.style.removeProperty(prop);
	}
}

export function removeOrphanZoomCards() {
	document.querySelectorAll('body > .card--novel').forEach((card) => card.remove());
}

function removeDimLayers() {
	document.querySelectorAll('.page-dim-back, .page-dim-front').forEach((dim) => dim.remove());
}

function fadeBlackIn(): Promise<void> {
	return new Promise((resolve) => {
		let dimFront = document.querySelector('.page-dim-front') as HTMLElement | null;
		if (!dimFront) {
			dimFront = document.createElement('div');
			dimFront.className = 'page-dim-front';
			document.body.appendChild(dimFront);
		}
		dimFront.classList.remove('revealing');

		requestAnimationFrame(() => {
			dimFront!.classList.add('show-black');
		});

		const done = () => resolve();
		dimFront.addEventListener(
			'transitionend',
			(ev) => {
				if (ev.propertyName === 'opacity') done();
			},
			{ once: true }
		);
		setTimeout(done, BLACK_FADE_MS + 80);
	});
}

function restoreCardToGrid(card: HTMLElement, placeholder: HTMLElement) {
	const parent = placeholder.parentElement;
	if (parent) {
		parent.insertBefore(card, placeholder);
	}
	placeholder.remove();
	clearZoomStyles(card);
}

function runReverseZoom(card: HTMLElement, dimFront: HTMLElement) {
	const parent = card.parentElement;
	if (!parent) {
		dimFront.remove();
		exitAnimationActive = false;
		return;
	}

	const rect = card.getBoundingClientRect();

	const placeholder = document.createElement('div');
	placeholder.className = 'card--novel-placeholder';
	placeholder.style.height = `${rect.height}px`;
	parent.insertBefore(placeholder, card);
	document.body.appendChild(card);

	applyZoomVars(card, rect);
	card.classList.add('is-zooming', 'is-zooming-active');

	const dimBack = document.createElement('div');
	dimBack.className = 'page-dim-back show';
	document.body.appendChild(dimBack);

	requestAnimationFrame(() => {
		requestAnimationFrame(() => {
			dimFront.classList.add('revealing');
			card.classList.remove('is-zooming-active');
			dimBack.classList.remove('show');
		});
	});

	setTimeout(() => {
		restoreCardToGrid(card, placeholder);
		dimBack.remove();
		dimFront.remove();
		exitAnimationActive = false;
	}, Math.max(ZOOM_MS, BLACK_FADE_MS) + 80);
}

export function enterNovelDualDim(event: MouseEvent, href: string) {
	event.preventDefault();
	const el = event.currentTarget as HTMLElement;
	const card = el.closest('.card--novel') as HTMLElement | null;
	if (!card || card.classList.contains('is-zooming')) return;

	const parent = card.parentElement;
	if (!parent) return;

	const rect = card.getBoundingClientRect();
	const novelId = extractNovelId(href);
	if (novelId) sessionStorage.setItem('novel-last-id', novelId);

	const placeholder = document.createElement('div');
	placeholder.className = 'card--novel-placeholder';
	placeholder.style.height = `${rect.height}px`;
	parent.insertBefore(placeholder, card);
	document.body.appendChild(card);

	applyZoomVars(card, rect);

	const dimBack = document.createElement('div');
	dimBack.className = 'page-dim-back';
	document.body.appendChild(dimBack);

	card.classList.add('is-zooming');

	requestAnimationFrame(() => {
		requestAnimationFrame(() => {
			dimBack.classList.add('show');
			card.classList.add('is-zooming-active');
		});
	});

	setTimeout(() => {
		const dimFront = document.createElement('div');
		dimFront.className = 'page-dim-front';
		document.body.appendChild(dimFront);

		requestAnimationFrame(() => {
			dimFront.classList.add('show-black');
		});

		let navigated = false;
		const navigate = () => {
			if (navigated) return;
			navigated = true;
			sessionStorage.setItem(ENTER_FLAG, '1');
			goto(href);
		};

		dimFront.addEventListener(
			'transitionend',
			(ev) => {
				if (ev.propertyName === 'opacity') navigate();
			},
			{ once: true }
		);
		setTimeout(navigate, BLACK_FADE_MS + 80);
	}, ZOOM_MS);
}

export async function exitNovel(novelId: string, href = '/'): Promise<void> {
	if (exitInProgress) return;
	exitInProgress = true;

	try {
		await fadeBlackIn();
		sessionStorage.setItem(EXIT_FLAG, novelId);
		await goto(href);
	} finally {
		exitInProgress = false;
	}
}

export function cleanupCardZoom() {
	removeOrphanZoomCards();
	document.querySelectorAll('.card--novel.is-zooming').forEach((node) => {
		const card = node as HTMLElement;
		if (card.parentElement === document.body) return;
		clearZoomStyles(card);
	});
	document.querySelectorAll('.card--novel-placeholder').forEach((node) => node.remove());
	document.querySelectorAll('.page-dim-back').forEach((dim) => dim.remove());
}

function revealNovelPage() {
	const dimFront = document.querySelector('.page-dim-front') as HTMLElement | null;
	if (!dimFront) return;

	requestAnimationFrame(() => {
		dimFront.classList.add('revealing');
		const remove = () => dimFront.remove();
		dimFront.addEventListener(
			'transitionend',
			(ev) => {
				if (ev.propertyName === 'opacity') remove();
			},
			{ once: true }
		);
		setTimeout(remove, BLACK_FADE_MS + 80);
	});
}

export function resetZoomState() {
	cleanupCardZoom();
	removeDimLayers();
	sessionStorage.removeItem(ENTER_FLAG);
	sessionStorage.removeItem(EXIT_FLAG);
}

export function handleNovelPageEnter() {
	removeOrphanZoomCards();
	document.querySelectorAll('.page-dim-back').forEach((dim) => dim.remove());
	document.querySelectorAll('.card--novel-placeholder').forEach((node) => node.remove());

	if (sessionStorage.getItem(ENTER_FLAG)) {
		sessionStorage.removeItem(ENTER_FLAG);
		revealNovelPage();
	}
}

export function handleNovelListEnter() {
	if (exitAnimationActive) return;

	const novelId = sessionStorage.getItem(EXIT_FLAG);

	if (!novelId) {
		removeOrphanZoomCards();
		removeDimLayers();
		return;
	}

	sessionStorage.removeItem(EXIT_FLAG);
	exitAnimationActive = true;

	let dimFront = document.querySelector('.page-dim-front') as HTMLElement | null;
	if (!dimFront) {
		dimFront = document.createElement('div');
		dimFront.className = 'page-dim-front show-black';
		document.body.appendChild(dimFront);
	} else {
		dimFront.classList.remove('revealing');
		dimFront.classList.add('show-black');
	}

	const tryReverse = (attempts = 30) => {
		const card = document.querySelector(
			`.card--novel[data-novel-id="${novelId}"]`
		) as HTMLElement | null;

		if (!card) {
			if (attempts > 0) {
				requestAnimationFrame(() => tryReverse(attempts - 1));
				return;
			}
			dimFront?.remove();
			removeOrphanZoomCards();
			exitAnimationActive = false;
			return;
		}

		runReverseZoom(card, dimFront);
	};

	requestAnimationFrame(() => tryReverse());
}
