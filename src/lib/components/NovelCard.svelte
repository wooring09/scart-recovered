<script lang="ts">
	import type { NovelDTO } from '$lib/server/model/novel';
	import { goto } from '$app/navigation';
	import { enterNovelDualDim } from '$lib/utils/novel-animation';

	let { novel }: { novel: NovelDTO } = $props();

	function formatDate(d: Date) {
		return d.toISOString().slice(0, 10);
	}
</script>

<article class="card card--novel" data-novel-id={novel.novelId}>
	<button
		class="card__click"
		type="button"
		aria-label="{novel.title} 읽기"
		onclick={(e) => enterNovelDualDim(e, `/novel/${novel.novelId}`)}
	></button>
	<div class="card__cover">
		<img src={novel.coverImage} alt="{novel.title} 표지" loading="lazy" class="card__img" />
	</div>
	<div class="card__body">
		<h3 class="card__title">{novel.title}</h3>
		<button class="card__meta" type="button" onclick={() => goto(`/user/${novel.writerUsername}`)}>
			{novel.writerUsername}
		</button>
		<div class="card__footer">
			<span class="badge">{novel.viewership}</span>
			<span class="badge">{formatDate(novel.updatedAt)}</span>
		</div>
	</div>
</article>

<style>
	.card--novel {
		position: relative;
		display: grid;
		grid-template-rows: 320px 1fr;
		background: var(--bg-secondary);
		border: 2px solid transparent;
		border-radius: 16px;
		overflow: hidden;
	}

	.card--novel:not(.is-zooming) {
		transition: 0.15s ease;
	}

	.card--novel:not(.is-zooming):hover {
		transform: translateY(-2px);
		border-color: var(--symbol-color);
		box-shadow: 0 8px 24px rgba(139, 92, 246, 0.15);
	}

	.card__click {
		position: absolute;
		inset: 0;
		z-index: 1;
		background: none;
		border: none;
		cursor: pointer;
	}

	.card__cover {
		overflow: hidden;
		background: #12122a;
	}

	.card__img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.card__body {
		display: grid;
		gap: 8px;
		padding: 14px;
		background: white;
	}

	.card__title {
		margin: 0;
		font-size: 16px;
		font-weight: 700;
	}

	.card__meta {
		margin: 0;
		font-size: 12px;
		z-index: 2;
		color: var(--text-muted);
		text-align: left;
		background: none;
		border: none;
		cursor: pointer;
		padding: 0;
	}

	.card__meta:hover {
		color: var(--symbol-color);
	}

	.card__footer {
		display: flex;
		justify-content: space-between;
	}

	.badge {
		padding: 2px 8px;
		border: 1px solid var(--border-color);
		border-radius: 999px;
		font-size: 12px;
		color: var(--text-muted);
	}
</style>
