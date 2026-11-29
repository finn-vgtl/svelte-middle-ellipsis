<script lang="ts">
	import {
		fileName,
		head,
		MiddleEllipsis,
		ratio,
		type SplitFunction,
		tail,
	} from "#lib";

	import { resolve } from "$app/paths";

	import CodeBlock from "../site/CodeBlock.svelte";
	import HeroDemo from "../site/HeroDemo.svelte";
	import InstallCommand from "../site/InstallCommand.svelte";
	import Resizable from "../site/Resizable.svelte";
	import { SITE_NAME } from "../site/site";
	import { LIST_EXAMPLE, playgroundCode, QUICK_START } from "../site/snippets";

	const description =
		"Middle ellipsis for Svelte 5. Truncates text in the middle with plain CSS, keeps the end visible, and puts the ellipsis right up against it.";

	const PATH = "src/routes/settings/notifications/+page.svelte";
	const HASH =
		"sha256:9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08";

	/**
	 * The playground's `split` choices, each with a text that shows it off. Those that take a count
	 * get it from the slider.
	 */
	const presets: {
		label: (count: number) => string;
		split: (count: number) => SplitFunction;
		counted?: boolean;
		sample: string;
	}[] = [
		{
			label: (count) => `tail(${count})`,
			split: (count) => tail(count),
			counted: true,
			sample: "quarterly-report-final-version-2.pdf",
		},
		{
			label: () => 'tail("/")',
			split: () => tail("/"),
			sample: PATH,
		},
		{
			label: () => "fileName({ before: 2 })",
			split: () => fileName({ before: 2 }),
			sample: "quarterly-report-final-version-2.pdf",
		},
		{
			label: (count) => `head(${count})`,
			split: (count) => head(count),
			counted: true,
			sample: PATH,
		},
		{
			label: () => 'head("-")',
			split: () => head("-"),
			sample: "INV-2026-000417-EXAMPLE-CORP",
		},
		{
			label: () => "ratio(1 / 3)",
			split: () => ratio(1 / 3),
			sample: HASH,
		},
	];

	let text = $state(presets[0].sample);
	let width = $state(220);
	let count = $state(8);
	let preset = $state(0);
	let truncated = $state(false);
	let usageFontSize = $state(15);

	/** Switches the preset, and the text along with it unless it was edited. */
	const choosePreset = (index: number) => {
		if (presets.some(({ sample }) => sample === text))
			text = presets[index].sample;
		preset = index;
	};

	const files = [
		"IMG_20261114_183522_HDR.jpg",
		"Invoice 2026-0417 — Example Corp.pdf",
		"node_modules/.pnpm/@sveltejs+kit@3.0.0/index.js",
		"notes.md",
		"Präsentation Quartalsbericht Q3 (überarbeitet).key",
		"🎉 launch-party-photos 🇩🇪.zip",
	];
</script>

<svelte:head>
	<title>{SITE_NAME} · Middle ellipsis for Svelte 5</title>
	<meta name="description" content={description} />
</svelte:head>

<section class="hero">
	<div class="container hero-grid">
		<div class="hero-copy">
			<p class="eyebrow">Svelte 5 component</p>
			<h1>Cut in the middle. Keep the end.</h1>
			<p class="lead">
				<code>MiddleEllipsis</code> truncates long text in the middle, so file names keep their
				extension and IDs keep their last digits. The ellipsis sits right against the end, at any
				width.
			</p>
			<div class="actions">
				<a class="button primary" href={resolve("/docs")}>Read the docs</a>
				<a class="button" href="#playground">Try the playground</a>
			</div>
			<InstallCommand />
		</div>
		<div class="hero-demo">
			<HeroDemo />
		</div>
	</div>
</section>

<main class="container">

	<section class="playground" id="playground" aria-labelledby="playground-title">
		<h2 id="playground-title" class="visually-hidden">Playground</h2>
		<div class="stage">
			<div class="box" style:width="{width}px">
				<MiddleEllipsis {text} split={presets[preset].split(count)} bind:truncated />
			</div>
		</div>
		<div class="controls">
			<label class="field wide">
				<span>Text</span>
				<input type="text" bind:value={text} />
			</label>
			<label class="field">
				<span>Width <output>{width}px</output></span>
				<input type="range" min="40" max="480" bind:value={width} />
			</label>
			<label class="field">
				<span>Count <output>{count}</output></span>
				<input
					type="range"
					min="0"
					max="20"
					disabled={!presets[preset].counted}
					bind:value={count}
				/>
			</label>
			<label class="field">
				<span>split</span>
				<select
					value={preset}
					onchange={(event) => choosePreset(Number(event.currentTarget.value))}
				>
					{#each presets as { label }, index (index)}
						<option value={index}>{label(count)}</option>
					{/each}
				</select>
			</label>
			<p class="status" aria-live="polite">{truncated ? "Truncated" : "Fits"}</p>
		</div>
		<CodeBlock
			code={playgroundCode(text, presets[preset].label(count), width)}
			title="Playground.svelte"
		/>
	</section>

	<section aria-labelledby="compare-title">
		<h2 id="compare-title">No gap before the end</h2>
		<p>
			The usual recipe puts the start in a flex item with <code>flex: 1</code> and
			<code>text-overflow: ellipsis</code>. It leaves a gap in two places. When the text fits, the
			start keeps growing and pushes the end away. When it doesn't, the ellipsis follows the last
			character that fits and the rest of the box stays empty, up to almost a character wide.
		</p>
		<p>
			Here, the text is measured in its own font and cut to the most whole characters that fit
			with the ellipsis and the end, so the ellipsis sits right against the end.
		</p>
		<div class="compare">
			<figure>
				<figcaption>Common <code>flex: 1</code> recipe</figcaption>
				<div class="row">
					<span class="naive"
						><span class="naive-start">report-v2</span><span class="naive-end">.pdf</span></span
					>
				</div>
				<div class="row">
					<span class="naive"
						><span class="naive-start">quarterly-report-final-version-</span><span
							class="naive-end">2.pdf</span
						></span
					>
				</div>
			</figure>
			<figure>
				<figcaption>MiddleEllipsis</figcaption>
				<div class="row"><MiddleEllipsis text="report-v2.pdf" split={tail(4)} /></div>
				<div class="row">
					<MiddleEllipsis text="quarterly-report-final-version-2.pdf" split={tail(5)} />
				</div>
			</figure>
		</div>
	</section>

	<section class="pair" aria-labelledby="files-title">
		<div>
			<h2 id="files-title">In a list</h2>
			<p>Drag the handle: every name keeps its extension.</p>
			<Resizable width={384} label="Resize the list">
				<ul class="files boxed">
					{#each files as file (file)}
						<li><MiddleEllipsis text={file} split={tail(8)} /></li>
					{/each}
				</ul>
			</Resizable>
		</div>
		<CodeBlock code={LIST_EXAMPLE} title="FileList.svelte" />
	</section>

	<section class="pair" aria-labelledby="usage-title">
		<div>
			<h2 id="usage-title">Usage</h2>
			<p>
				Import <code>MiddleEllipsis</code>, give its container a width, and pick what stays
				visible with <code>split</code>. Font, size and colour are inherited.
			</p>
			<Resizable width={192} label="Resize the usage example">
				<div class="demo-text" style:font-size="{usageFontSize}px">
					<MiddleEllipsis text="quarterly-report-final-version-2.pdf" split={tail(8)} />
				</div>
			</Resizable>
			<label class="field font-size">
				<span>Font size <output>{usageFontSize}px</output></span>
				<input type="range" min="10" max="24" bind:value={usageFontSize} />
			</label>
		</div>
		<CodeBlock code={QUICK_START} title="FileName.svelte" />
	</section>
</main>

<section class="cta" aria-labelledby="cta-title">
	<div class="container">
		<h2 id="cta-title">Ready to keep the end in view?</h2>
		<p>Every prop, split helper and option is covered in the docs.</p>
		<a class="button primary" href={resolve("/docs")}>Read the docs</a>
	</div>
</section>

<style>
	main {
		padding-block: 3rem 4rem;
		display: flex;
		flex-direction: column;
		gap: 3.5rem;
	}

	.hero {
		padding: 3rem 0;
		border-bottom: 1px solid var(--border);
	}

	.hero-grid {
		display: grid;
		gap: 2.5rem;
		align-items: center;
		grid-template-columns: minmax(0, 1fr);
	}

	@media (min-width: 900px) {
		.hero {
			padding: 5rem 0 4rem;
		}

		.hero-grid {
			grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
			gap: 3rem;
		}
	}

	.eyebrow {
		margin: 0 0 0.75rem;
		font-size: 0.8rem;
		font-weight: 600;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--accent-text);
	}

	h1 {
		margin: 0;
		font-size: clamp(2.25rem, 6vw, 3.75rem);
		line-height: 1.05;
		letter-spacing: -0.03em;
	}

	.lead {
		margin: 1.25rem 0 1.75rem;
		font-size: 1.125rem;
		color: var(--text-muted);
		max-width: 34rem;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		margin-bottom: 1.75rem;
	}

	.hero-demo {
		display: flex;
		align-items: center;
		min-height: 16rem;
		padding: 2rem 1.5rem;
		border: 1px solid var(--border);
		border-radius: 16px;
		background:
			radial-gradient(
				circle at 50% 0%,
				color-mix(in srgb, var(--accent) 12%, transparent),
				transparent 70%
			),
			var(--surface-muted);
	}

	h2 {
		margin: 0 0 0.75rem;
		font-size: 1.35rem;
		letter-spacing: -0.01em;
	}

	/* Prose keeps a readable line length on the wide page. */
	section > p,
	.pair p {
		color: var(--text-muted);
		max-width: 46rem;
	}

	.cta {
		padding: 4rem 0;
		border-top: 1px solid var(--border);
		text-align: center;
	}

	.cta h2 {
		font-size: 1.75rem;
		line-height: 1.2;
		letter-spacing: -0.02em;
	}

	.cta p {
		margin: 0 0 1.5rem;
		color: var(--text-muted);
	}

	/* A demo with its text, and its code beside it on wide screens. */
	.pair {
		display: grid;
		gap: 1.5rem;
		grid-template-columns: minmax(0, 1fr);
		align-items: start;
	}

	@media (min-width: 900px) {
		.pair {
			grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
			gap: 3rem;
		}
	}

	.playground {
		border: 1px solid var(--border);
		border-radius: var(--radius);
		overflow: hidden;
	}

	.stage {
		display: flex;
		justify-content: center;
		padding: 3rem 1rem;
		background: var(--surface-muted);
		border-bottom: 1px solid var(--border);
		overflow: hidden;
	}

	.box {
		max-width: 100%;
		padding: 0.5rem 0.75rem;
		border: 1px dashed var(--border-strong);
		border-radius: 6px;
		background: var(--surface);
		font-size: 1.1rem;
	}

	.controls {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
		gap: 1rem 1.5rem;
		align-items: end;
		padding: 1.25rem;
	}

	.field {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		font-size: 0.85rem;
		color: var(--text-muted);
	}

	.field span {
		display: flex;
		justify-content: space-between;
	}

	.field.wide {
		grid-column: 1 / -1;
	}

	.field input[type="text"],
	.field select {
		font: inherit;
		font-size: 0.95rem;
		padding: 0.45rem 0.6rem;
		border: 1px solid var(--border);
		border-radius: 6px;
		background: var(--surface);
		color: var(--text);
	}

	/* As tall as the select, so labels and controls line up across the row. */
	.field input[type="range"],
	.field select {
		height: 2.25rem;
		margin: 0;
	}

	.field input[type="range"] {
		accent-color: var(--accent);
	}

	output {
		font-family: var(--font-mono);
		color: var(--text);
	}

	.font-size {
		max-width: 16rem;
		margin-top: 1rem;
	}

	.status {
		margin: 0;
		font-size: 0.85rem;
		font-family: var(--font-mono);
		color: var(--text);
	}

	/* Part of the playground's box, under the controls. */
	.playground > :global(.code-block) {
		border: 0;
		border-top: 1px solid var(--border);
		border-radius: 0;
	}

	.compare {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
		gap: 1rem;
	}

	figure {
		margin: 0;
		padding: 1rem;
		border: 1px solid var(--border);
		border-radius: var(--radius);
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	figcaption {
		font-size: 0.85rem;
		color: var(--text-muted);
	}

	.row {
		width: 13rem;
		max-width: 100%;
		padding: 0.35rem 0.5rem;
		border: 1px dashed var(--border-strong);
		border-radius: 6px;
	}

	.naive {
		display: flex;
		white-space: pre;
	}

	.naive-start {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.naive-end {
		flex-shrink: 0;
	}

	section > :global(.resizable) + :global(.code-block),
	:global(.code-block) + :global(.code-block) {
		margin-top: 1.5rem;
	}

</style>
