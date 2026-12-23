<script lang="ts">
	import CoverCard from './CoverCard.svelte';
	import { createNovelAndEdit } from '$lib/client/create-novel';
	import { tick } from 'svelte';

	let { coverCards }: { coverCards: (string | null)[] } = $props();
	let laneEl: HTMLDivElement | undefined = $state();
	let creatingNovel = $state(false);

	const FALLBACK_COVERS = ['/image/novel_cover/1.png', '/image/novel_cover/2.png', '/image/novel_cover/3.png'];
	const SCROLL_PX_PER_SEC = 48;

	const tiles = $derived(
		coverCards.map((cover, index) => cover ?? FALLBACK_COVERS[index % FALLBACK_COVERS.length])
	);

	function waitForLaneImages(lane: HTMLElement): Promise<void> {
		const images = lane.querySelectorAll('img');
		if (images.length === 0) return Promise.resolve();

		return Promise.all(
			Array.from(images).map(
				(img) =>
					new Promise<void>((resolve) => {
						if (img.complete) resolve();
						else {
							img.addEventListener('load', () => resolve(), { once: true });
							img.addEventListener('error', () => resolve(), { once: true });
						}
					})
			)
		).then(() => undefined);
	}

	function waitForLayout(lane: HTMLElement): Promise<void> {
		return new Promise((resolve) => {
			const check = (attempts = 30) => {
				if (lane.scrollWidth > 0 || attempts <= 0) {
					resolve();
					return;
				}
				requestAnimationFrame(() => check(attempts - 1));
			};
			check();
		});
	}

	function startLaneMotion(lane: HTMLElement) {
		let offset = 0;
		let last = performance.now();
		let rafId = 0;

		const step = (now: number) => {
			const dt = Math.min((now - last) / 1000, 0.05);
			last = now;

			const loopWidth = lane.scrollWidth / 2;
			if (loopWidth > 0) {
				offset -= SCROLL_PX_PER_SEC * dt;
				if (offset <= -loopWidth) offset += loopWidth;
				lane.style.transform = `translate3d(${offset}px, 0, 0)`;
			}

			rafId = requestAnimationFrame(step);
		};

		rafId = requestAnimationFrame(step);
		return () => cancelAnimationFrame(rafId);
	}

	$effect(() => {
		if (!laneEl) return;

		let stopMotion: (() => void) | undefined;
		let cancelled = false;

		void (async () => {
			await tick();
			await waitForLaneImages(laneEl!);
			await waitForLayout(laneEl!);
			if (cancelled) return;
			stopMotion = startLaneMotion(laneEl!);
		})();

		return () => {
			cancelled = true;
			stopMotion?.();
			laneEl!.style.transform = '';
		};
	});

	async function startNewNovel() {
		if (creatingNovel) return;
		creatingNovel = true;
		try {
			await createNovelAndEdit();
		} finally {
			creatingNovel = false;
		}
	}
</script>

<div class="hero-with-wall">
	<div class="cover-wall" aria-hidden="true">
		<div class="wall-row">
			<div class="lane" bind:this={laneEl}>
				<div class="track">
					{#each tiles as cover, i (`track-a-${i}`)}
						<CoverCard coverImage={cover} eager />
					{/each}
				</div>
				<div class="track" aria-hidden="true">
					{#each tiles as cover, i (`track-b-${i}`)}
						<CoverCard coverImage={cover} eager />
					{/each}
				</div>
			</div>
		</div>
	</div>

	<div class="hero-content">
		<h1 class="text-title hero-title">SCART에 오신 것을 환영합니다</h1>
		<p class="text-secondary hero-subtitle">
			창작자와 독자를 연결하는 서천고등학교 웹소설 플랫폼
		</p>
		<div class="hero-actions">
			<button class="normal-btn" type="button" disabled={creatingNovel} onclick={startNewNovel}>
				{creatingNovel ? '생성 중…' : '새 소설 시작하기'}
			</button>
			<a class="symbol-btn" href="/explore">탐색하기</a>
		</div>
	</div>
</div>

<style>
	.hero-with-wall {
		position: relative;
		overflow: hidden;
		isolation: isolate;
		min-height: 22rem;
		padding: 3rem 1.5rem;
		border-radius: 1rem;
		text-align: center;
		color: #fff;
		background-image: var(--symbol-gradient);
	}

	.hero-with-wall::after {
		content: '';
		position: absolute;
		inset: 0;
		z-index: 1;
		pointer-events: none;
		background: linear-gradient(to bottom, rgba(0, 0, 0, 0.35), rgba(0, 0, 0, 0.5));
	}

	.hero-content {
		position: relative;
		z-index: 2;
	}

	.hero-title {
		margin: 0 0 1.5rem;
		font-size: clamp(1.75rem, 4vw, 3rem);
		color: #fff;
		word-break: keep-all;
	}

	.hero-subtitle {
		margin: 0 0 1.5rem;
		font-size: clamp(1rem, 2.2vw, 1.5rem);
		color: rgba(255, 255, 255, 0.92);
		word-break: keep-all;
	}

	.cover-wall {
		position: absolute;
		inset: 0;
		z-index: 0;
		overflow: hidden;
		pointer-events: none;
		filter: saturate(0.95);
	}

	.wall-row {
		position: absolute;
		inset: 0;
		overflow: hidden;
	}

	.lane {
		display: flex;
		flex-wrap: nowrap;
		width: max-content;
		height: 100%;
		will-change: transform;
	}

	.track {
		display: flex;
		flex: 0 0 auto;
		align-items: stretch;
		height: 100%;
	}

	.hero-actions {
		display: flex;
		justify-content: center;
		flex-wrap: wrap;
		gap: 1rem;
	}
</style>
