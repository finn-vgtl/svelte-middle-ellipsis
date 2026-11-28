<script lang="ts">
	import {
		fileName,
		head,
		MiddleEllipsis,
		ratio,
		type SplitFunction,
		tail,
	} from "#lib";

	import CodeBlock from "../site/CodeBlock.svelte";
	import InstallCommand from "../site/InstallCommand.svelte";
	import PathCell from "../site/PathCell.svelte";
	import PATH_CELL_SOURCE from "../site/PathCell.svelte?raw";
	import Resizable from "../site/Resizable.svelte";
	import { SITE_NAME } from "../site/site";
	import {
		ATTACHMENT_EXAMPLE,
		LIST_EXAMPLE,
		playgroundCode,
		QUICK_START,
		SPLIT_EXAMPLE,
	} from "../site/snippets";
	import { tooltip } from "../site/tooltip";

	const description =
		"Middle ellipsis for Svelte 5. Truncates text in the middle with plain CSS, keeps the end visible, and puts the ellipsis right up against it.";

	const PATH = "src/routes/settings/notifications/+page.svelte";
	const HASH =
		"sha256:9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08";

	/** The example's own source, importing from the package as users do. */
	const PATH_CELL_EXAMPLE = PATH_CELL_SOURCE.replace(
		'"#lib"',
		'"svelte-middle-ellipsis"',
	);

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

	type Option = { name: string; type: string; fallback: string; body: string };

	const otherwise: Option = {
		name: "otherwise",
		type: "SplitFunction",
		fallback: "—",
		body: "The split for text without an extension, such as `tail(6)`. Without it, that text is truncated at its end.",
	};

	/** The split helpers, each with its signatures and options. */
	const helpers: {
		id: string;
		signatures: string[];
		body: string;
		/** A live example, showing a form or option the split list above doesn't. */
		demo: { text: string; code: string; split: SplitFunction };
		options: Option[];
	}[] = [
		{
			id: "tail",
			signatures: ["tail(count)", "tail(delimiter, options?)"],
			body: "Keeps the end visible: the last `count` characters, or everything from the last `delimiter` on, the delimiter included. The middle goes first, then the end, so the ellipsis sits right before the end. `tail(0)` truncates at the end. When the end and the ellipsis alone are wider than the space, the end loses its beginning, so the ellipsis stays in front of it.",
			demo: {
				text: "IMG_20261114_183522_HDR.jpg",
				code: "tail(8)",
				split: tail(8),
			},
			options: [
				{
					name: "before",
					type: "number",
					fallback: "0",
					body: "Characters before the delimiter that stay visible too. Only with a delimiter.",
				},
				{
					...otherwise,
					body: "The split for text without the delimiter, such as `tail(6)`. Only with a delimiter. Without it, that text is truncated at its end.",
				},
			],
		},
		{
			id: "fileName",
			signatures: ["fileName(options?)"],
			body: "Keeps the extension, from the last `.` of the file name. Looks past `/` and `\\` in paths, keeps only the last extension of `backup.tar.gz`, and treats `.bashrc` as a name without one.",
			demo: {
				text: "backups/2026/before-the-migration.tar.gz",
				code: "fileName({ before: 3 })",
				split: fileName({ before: 3 }),
			},
			options: [
				{
					name: "before",
					type: "number",
					fallback: "0",
					body: "Characters of the name before the extension that stay visible too. Never reaches into the folders of a path.",
				},
				otherwise,
			],
		},
		{
			id: "head",
			signatures: ["head(count, options?)", "head(delimiter, options?)"],
			body: "Keeps the beginning visible: the first `count` characters, or everything up to and including the first `delimiter`. Everything after the head is cut at its beginning, so the ellipsis sits right after the head. Once nothing else is left, the head is cut at its end, like plain `text-overflow: ellipsis`.",
			demo: {
				text: PATH,
				code: 'head("/", { ratio: 0.5 })',
				split: head("/", { ratio: 0.5 }),
			},
			options: [
				{
					name: "ratio",
					type: "number",
					fallback: "1",
					body: "Where the ellipsis settles once the head takes up that much of the width, as a fraction from the start, so both sides shrink from then on. Use it when many texts share the head, as paths in one folder do, so they don't all narrow to the same `src/…`.",
				},
				{
					...otherwise,
					body: "The split for text without the delimiter. Only with a delimiter. Without it, that text is truncated at its end.",
				},
			],
		},
		{
			id: "ratio",
			signatures: ["ratio(fraction)"],
			body: "Keeps the ellipsis at `fraction` of the width, from the start of the text, at every width: `0.5` in the middle, `1 / 3` after the first third. Both sides shrink as the space narrows. Clamped to `0`–`1`.",
			demo: { text: HASH, code: "ratio(0.5)", split: ratio(0.5) },
			options: [],
		},
	];

	const indices: Option[] = [
		{
			name: "end",
			type: "number",
			fallback: "—",
			body: "Where the end begins. Everything from here on stays visible. Missing, negative or non-finite means no end, so the text is truncated at its end. Ignored with a head or a ratio.",
		},
		{
			name: "head",
			type: "number",
			fallback: "—",
			body: "Where the head ends. The head stays and everything after it is cut at its beginning. Missing, invalid or zero means no head.",
		},
		{
			name: "ratio",
			type: "number",
			fallback: "1 with a head",
			body: "Where the ellipsis settles, as a fraction of the width from the start, `0`–`1`. With a head, once the head takes up that much; without one, at every width.",
		},
	];

	const props = [
		{
			name: "text",
			type: "string",
			fallback: "—",
			body: "The text to display, on a single line with whitespace preserved. Required.",
		},
		{
			name: "split",
			type: "(text) => number | { head, end, ratio }",
			fallback: "tail(6)",
			body: "Decides what stays visible: the end, a head at the beginning, or where the ellipsis settles. Use the head, tail, ratio and fileName helpers, or your own function returning UTF-16 offsets.",
		},
		{
			name: "showTitle",
			type: "boolean",
			fallback: "true",
			body: "Shows the full text in the native tooltip while truncated. A title you pass wins.",
		},
		{
			name: "truncated",
			type: "boolean",
			fallback: "false",
			body: "Bindable, read-only. Whether the text is currently truncated.",
		},
	];
</script>

<!-- Text with `code` in backticks. -->
{#snippet prose(text: string)}
	{#each text.split("`") as part, index (index)}{#if index % 2}<code>{part}</code
			>{:else}{part}{/if}{/each}
{/snippet}

{#snippet optionTable(rows: Option[], caption: string)}
	<div class="table-wrap">
		<table>
			<caption class="visually-hidden">{caption}</caption>
			<thead>
				<tr><th>Option</th><th>Type</th><th>Default</th><th>Description</th></tr>
			</thead>
			<tbody>
				{#each rows as row (row.name)}
					<tr>
						<td class="name"><code>{row.name}</code></td>
						<td class="type"><code>{row.type}</code></td>
						<td class="fallback" class:none={row.fallback === "—"}><code>{row.fallback}</code></td>
						<td class="body">{@render prose(row.body)}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
{/snippet}

<svelte:head>
	<title>{SITE_NAME} · Middle ellipsis for Svelte 5</title>
	<meta name="description" content={description} />
</svelte:head>

<main class="container">
	<section class="hero">
		<h1>Middle ellipsis for Svelte</h1>
		<p class="lead">
			Truncates long text in the middle and keeps the end in view, so file names keep their
			extension and IDs keep their last digits. The ellipsis sits right against the end, at any
			width.
		</p>
		<InstallCommand />
	</section>

	<section class="playground" aria-labelledby="playground-title">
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

	<section aria-labelledby="files-title">
		<h2 id="files-title">In a list</h2>
		<p>Drag the handle: every name keeps its extension.</p>
		<Resizable width={384} label="Resize the list">
			<ul class="files boxed">
				{#each files as file (file)}
					<li><MiddleEllipsis text={file} split={tail(8)} /></li>
				{/each}
			</ul>
		</Resizable>
		<CodeBlock code={LIST_EXAMPLE} title="FileList.svelte" />
	</section>

	<section id="usage" aria-labelledby="usage-title">
		<h2 id="usage-title">Usage</h2>
		<p>
			The component is an inline flex box with <code>max-width: 100%</code>. Constrain its
			container, or give it a <code>max-width</code> of its own, and it truncates when the text
			runs out of room. Font, size and colour are inherited.
		</p>
		<Resizable width={192} label="Resize the quick start example">
			<div class="demo-text">
				<MiddleEllipsis text="quarterly-report-final-version-2.pdf" split={tail(8)} />
			</div>
		</Resizable>
		<CodeBlock code={QUICK_START} title="FileName.svelte" />
		<p>
			While the text is truncated, the full text is shown in the native tooltip. Turn that off and
			read <code>truncated</code> to do something else:
		</p>
		<Resizable width={320} label="Resize the path example">
			<div class="demo-text"><PathCell path={PATH} /></div>
		</Resizable>
		<CodeBlock code={PATH_CELL_EXAMPLE} title="PathCell.svelte" />
		<ul class="notes">
			<li>
				<strong>Accessibility</strong> — screen readers read the full text once, as one word. The
				drawn text is hidden from them.
			</li>
			<li>
				<strong>Selection</strong> — the text is selected as a whole: dragging over any of it
				selects all of it, and copying gives exactly the full text.
			</li>
			<li>
				<strong>Characters</strong> — <code>head</code> and <code>tail</code> count grapheme
				clusters, so an emoji, a flag or a letter with an accent is never cut in half.
			</li>
			<li>
				<strong>Direction</strong> — <code>dir="auto"</code> by default, so right-to-left text keeps
				its end on the left. Only pass a <code>dir</code> that matches the text: forcing
				<code>dir="rtl"</code> on Latin text puts its end on the left.
			</li>
			<li>
				<strong>SSR</strong> — the server sends the full text, truncated at its end. Cutting it in
				the middle and <code>truncated</code> wait for the browser to measure it.
			</li>
		</ul>
	</section>

	<section aria-labelledby="split-title">
		<h2 id="split-title">Choosing what stays visible</h2>
		<p>
			Pass <code>split</code> to pick what stays visible. <code>tail</code> keeps the end: a
			number of characters, or everything from the last delimiter on. The middle goes first and
			the end last. <code>head</code> keeps the beginning instead: everything after it goes first, then
			the head is cut at its end.
			<code>ratio</code> keeps the ellipsis at a fraction of the width. Drag the handle to see each
			give way.
		</p>
		<Resizable width={272} label="Resize the split examples">
			<ul class="files boxed">
				<li>
					<MiddleEllipsis text={PATH} split={tail("/", { otherwise: tail(6) })} />
				</li>
				<li>
					<MiddleEllipsis
						text="quarterly-report-final-version-2.pdf"
						split={fileName({ before: 2 })}
					/>
				</li>
				<li>
					<MiddleEllipsis
						text="INV-2026-000417-EXAMPLE-CORP"
						split={head("-")}
					/>
				</li>
				<li><MiddleEllipsis text={HASH} split={ratio(1 / 3)} /></li>
			</ul>
		</Resizable>
		<CodeBlock code={SPLIT_EXAMPLE} title="Split.svelte" />
	</section>

	<section id="helpers" aria-labelledby="helpers-title">
		<h2 id="helpers-title">Split helpers</h2>
		<p>
			Counts are in user-perceived characters, so an emoji or a flag counts as one. A delimiter is
			found as is, and an empty one counts as missing.
		</p>
		{#each helpers as helper (helper.id)}
			<article class="helper" id="helper-{helper.id}" aria-labelledby="helper-{helper.id}-title">
				<h3 id="helper-{helper.id}-title">
					{#each helper.signatures as signature, index (signature)}{#if index > 0}<br />{/if}<code
							>{signature}</code
						>{/each}
				</h3>
				<p>{@render prose(helper.body)}</p>
				<figure class="demo">
					<figcaption><code>split={"{"}{helper.demo.code}{"}"}</code></figcaption>
					<Resizable width={240} label="Resize the {helper.id} example">
						<div class="demo-text">
							<MiddleEllipsis text={helper.demo.text} split={helper.demo.split} />
						</div>
					</Resizable>
				</figure>
				{#if helper.options.length > 0}
					{@render optionTable(helper.options, `Options of ${helper.id}`)}
				{/if}
			</article>
		{/each}
		<article class="helper" id="helper-custom" aria-labelledby="helper-custom-title">
			<h3 id="helper-custom-title">Your own split</h3>
			<p>
				<code>split</code> is a function of the text. It returns the UTF-16 offset where the end
				begins, as string methods like <code>lastIndexOf</code> do, or
				<code>{"{ head, end, ratio }"}</code>. An offset inside a character moves to its beginning,
				so <code>(text) =&gt; text.lastIndexOf("/")</code> is a valid split.
			</p>
			{@render optionTable(indices, "Fields of the object a split returns")}
		</article>
	</section>

	<section id="attachments" aria-labelledby="attachments-title">
		<h2 id="attachments-title">Attachments</h2>
		<p>
			Attachments (<code>{"{@attach}"}</code>, Svelte 5.29 or later) are forwarded to the host
			<code>&lt;span&gt;</code> along with the other attributes, so tooltip, popover and
			observer attachments work on the component as on any element.
		</p>
		<p>
			That makes the tooltip bring-your-own: the component sets <code>title</code> to the full
			text while it is truncated, and a tooltip attachment that reads <code>title</code> shows it
			in its own style instead. Hover over a truncated name:
		</p>
		<Resizable width={256} label="Resize the tooltip example">
			<ul class="files boxed">
				{#each files.slice(0, 3) as file (file)}
					<li><MiddleEllipsis text={file} split={tail(8)} {@attach tooltip} /></li>
				{/each}
			</ul>
		</Resizable>
		<CodeBlock code={ATTACHMENT_EXAMPLE} title="FileList.svelte" />
	</section>

	<section id="props" aria-labelledby="props-title">
		<h2 id="props-title">Props</h2>
		<div class="table-wrap">
			<table>
				<thead>
					<tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr>
				</thead>
				<tbody>
					{#each props as prop (prop.name)}
						<tr>
							<td class="name"><code>{prop.name}</code></td>
							<td class="type"><code>{prop.type}</code></td>
							<td class="fallback" class:none={prop.fallback === "—"}><code>{prop.fallback}</code></td>
							<td class="body">{prop.body}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		<p>
			All other attributes (<code>class</code>, <code>style</code>, <code>id</code>,
			<code>data-*</code>, event handlers) and <a href="#attachments">attachments</a> are
			forwarded to the host <code>&lt;span&gt;</code>.
		</p>
	</section>
</main>

<style>
	main {
		padding-block: 3rem 4rem;
		display: flex;
		flex-direction: column;
		gap: 3.5rem;
		max-width: 52rem;
	}

	h1 {
		margin: 0 0 1rem;
		font-size: clamp(2rem, 6vw, 3rem);
		line-height: 1.1;
		letter-spacing: -0.03em;
	}

	h2 {
		margin: 0 0 0.75rem;
		font-size: 1.35rem;
		letter-spacing: -0.01em;
	}

	section > p {
		color: var(--text-muted);
	}

	.lead {
		font-size: 1.1rem;
		margin: 0 0 1.5rem;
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

	.files {
		list-style: none;
		margin: 0;
		padding: 0;
		border: 1px solid var(--border);
		border-radius: var(--radius);
		max-width: 24rem;
	}

	.files li {
		padding: 0.6rem 1rem;
		font-size: 0.95rem;
	}

	.files li + li {
		border-top: 1px solid var(--border);
	}

	/* Inside a resizable box, which draws the border and sets the width. */
	.files.boxed {
		border: 0;
		max-width: none;
	}

	.helper + .helper {
		margin-top: 2rem;
	}

	h3 {
		margin: 0 0 0.5rem;
		font-size: 1rem;
		line-height: 1.8;
	}

	.helper > p {
		color: var(--text-muted);
		margin: 0 0 0.75rem;
	}

	.demo {
		margin: 0 0 1rem;
		padding: 0;
		border: 0;
		gap: 0.5rem;
	}

	.demo-text {
		padding: 0.6rem 1rem;
		font-size: 0.95rem;
	}

	section > :global(.resizable) + :global(.code-block),
	:global(.code-block) + :global(.code-block) {
		margin-top: 1.5rem;
	}

	.notes {
		padding-left: 1.25rem;
		color: var(--text-muted);
	}

	.notes li + li {
		margin-top: 0.5rem;
	}

	.notes strong {
		color: var(--text);
	}

	:global(.code-block) + p {
		margin-top: 1.5rem;
	}

	.table-wrap {
		overflow-x: auto;
		border: 1px solid var(--border);
		border-radius: var(--radius);
	}

	table {
		width: 100%;
		border-collapse: collapse;
		font-size: 0.9rem;
	}

	th,
	td {
		text-align: left;
		padding: 0.6rem 0.9rem;
		vertical-align: top;
	}

	th {
		font-weight: 600;
		background: var(--surface-muted);
	}

	tbody tr {
		border-top: 1px solid var(--border);
	}

	/* Names and defaults stay on one line; types only break at spaces. */
	td code {
		overflow-wrap: normal;
	}

	.name,
	.fallback {
		white-space: nowrap;
	}

	.type {
		min-width: 9rem;
	}

	/* On phones, each prop becomes a card: name, type and default on one line, then the text. */
	@media (max-width: 40rem) {
		thead {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
		}

		tbody tr {
			display: flex;
			flex-wrap: wrap;
			align-items: baseline;
			gap: 0.35rem 0.6rem;
			padding: 0.75rem 0.9rem;
		}

		tbody tr:first-child {
			border-top: 0;
		}

		td {
			padding: 0;
		}

		.type {
			min-width: 0;
		}

		.fallback::before {
			content: "default ";
			color: var(--text-muted);
			font-size: 0.8rem;
		}

		.fallback.none {
			display: none;
		}

		.body {
			flex-basis: 100%;
			color: var(--text-muted);
		}
	}
</style>
