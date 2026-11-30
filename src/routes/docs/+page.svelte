<script lang="ts">
	import {
		fileName,
		head,
		MiddleEllipsis,
		ratio,
		type SplitFunction,
		tail,
	} from "#lib";

	import CodeBlock from "../../site/CodeBlock.svelte";
	import InstallCommand from "../../site/InstallCommand.svelte";
	import OptionTable, { type OptionRow } from "../../site/OptionTable.svelte";
	import PathCell from "../../site/PathCell.svelte";
	import PATH_CELL_SOURCE from "../../site/PathCell.svelte?raw";
	import Prose from "../../site/Prose.svelte";
	import Resizable from "../../site/Resizable.svelte";
	import { SITE_NAME } from "../../site/site";
	import {
		ATTACHMENT_EXAMPLE,
		LINES_EXAMPLE,
		QUICK_START,
		SPLIT_EXAMPLE,
	} from "../../site/snippets";
	import { tooltip } from "../../site/tooltip";

	const description =
		"Documentation for svelte-middle-ellipsis: installation, reading truncated, choosing what stays visible, multiple lines, attachments, and every prop and split helper with its options.";

	const PATH = "src/routes/settings/notifications/+page.svelte";
	const CARD_TITLE =
		"Notes from the platform team offsite in the mountains, 2026-11-30";
	const SIDEBAR_PATH = "src/routes/settings/notifications/email/+page.svelte";
	const HASH =
		"sha256:9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08";

	/** The example's own source, importing from the package as users do. */
	const PATH_CELL_EXAMPLE = PATH_CELL_SOURCE.replace(
		'"#lib"',
		'"svelte-middle-ellipsis"',
	);

	const files = [
		"IMG_20261114_183522_HDR.jpg",
		"Invoice 2026-0417 — Example Corp.pdf",
		"node_modules/.pnpm/@sveltejs+kit@3.0.0/index.js",
	];

	type Option = OptionRow;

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
			body: "Keeps the ellipsis at `fraction` of the width, from the start of the text, at every width: `0.5` in the middle, `2 / 3` after the first two thirds. Both sides shrink as the space narrows. Clamped to `0`–`1`.",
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
			body: "The text to display, with whitespace preserved. Required.",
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
		{
			name: "lines",
			type: "number",
			fallback: "1",
			body: "How many lines the text may wrap over before it is cut in the middle. With more than one, the component is block-level and a `ratio` is ignored.",
		},
	];
</script>

<svelte:head>
	<title>Documentation · {SITE_NAME}</title>
	<meta name="description" content={description} />
</svelte:head>

<h1>Documentation</h1>
<p class="lead">
	Everything about <code>MiddleEllipsis</code>, from installation to every prop and split helper.
</p>

<p class="group">Getting started</p>

<section>
	<h2 id="installation">Installation</h2>
	<p>
		It requires Svelte <code>^5.7.0</code>, and Svelte 5.29 or later for
		<a href="#attachments">attachments</a>.
	</p>
	<InstallCommand />
</section>

<section>
	<h2 id="quick-start">Quick start</h2>
	<p>
		The component is an inline flex box with <code>max-width: 100%</code>. Constrain its
		container, or give it a <code>max-width</code> of its own, and it truncates when the text runs
		out of room. Font, size and colour are inherited. To let it wrap first, see
		<a href="#lines">Multiple lines</a>. Drag the handle:
	</p>
	<Resizable width={192} label="Resize the quick start example">
		<div class="demo-text">
			<MiddleEllipsis text="quarterly-report-final-version-2.pdf" split={tail(8)} />
		</div>
	</Resizable>
	<CodeBlock code={QUICK_START} title="FileName.svelte" />
</section>

<section>
	<h2 id="truncated">Reading truncated</h2>
	<p>
		While the text is truncated, the full text is shown in the native tooltip. Turn that off and
		read <code>truncated</code> to do something else:
	</p>
	<Resizable width={320} label="Resize the path example">
		<div class="demo-text"><PathCell path={PATH} /></div>
	</Resizable>
	<CodeBlock code={PATH_CELL_EXAMPLE} title="PathCell.svelte" />
	<p>
		Or keep the <code>title</code> and show it in a tooltip of your own with an
		<a href="#attachments">attachment</a>.
	</p>
</section>

<section>
	<h2 id="behaviour">Behaviour</h2>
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
			<strong>SSR</strong> — the server sends the full text, truncated at its end, on its last
			line with <code>lines</code>. Cutting it in the middle and <code>truncated</code> wait for
			the browser to measure it.
		</li>
	</ul>
</section>

<p class="group">Guides</p>

<section>
	<h2 id="choosing">Choosing what stays visible</h2>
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
			<li><MiddleEllipsis text={HASH} split={ratio(2 / 3)} /></li>
		</ul>
	</Resizable>
	<CodeBlock code={SPLIT_EXAMPLE} title="Split.svelte" />
</section>

<section>
	<h2 id="lines">Multiple lines</h2>
	<p>
		Pass <code>lines</code> to let the text wrap over that many lines before it is cut. The
		ellipsis goes on the last line, right before the end, or right after the head with
		<code>head</code>. The component then takes its width from its container, and the text wraps
		at spaces, and anywhere else a line has no room, so paths and URLs wrap too. A
		<code>ratio</code> is ignored. Drag the handles:
	</p>
	<Resizable width={288} label="Resize the card title example">
		<div class="demo-text card-title">
			<MiddleEllipsis text={CARD_TITLE} split={tail(10)} lines={2} />
		</div>
	</Resizable>
	<Resizable width={160} label="Resize the sidebar path example">
		<div class="demo-text">
			<MiddleEllipsis text={SIDEBAR_PATH} split={tail("/")} lines={2} />
		</div>
	</Resizable>
	<CodeBlock code={LINES_EXAMPLE} title="Lines.svelte" />
</section>

<section>
	<h2 id="attachments">Attachments</h2>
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

<p class="group">API reference</p>

<section>
	<h2 id="props">Props</h2>
	<OptionTable rows={props} caption="Props of MiddleEllipsis" label="Prop" />
	<p>
		All other attributes (<code>class</code>, <code>style</code>, <code>id</code>,
		<code>data-*</code>, event handlers) and <a href="#attachments">attachments</a> are forwarded
		to the host <code>&lt;span&gt;</code>.
	</p>
</section>

<section>
	<h2 id="split-helpers">Split helpers</h2>
	<p>
		Counts are in user-perceived characters, so an emoji or a flag counts as one. A delimiter is
		found as is, and an empty one counts as missing.
	</p>
	{#each helpers as helper (helper.id)}
		<section class="helper" aria-labelledby={helper.id}>
			<h3 id={helper.id}>
				{#each helper.signatures as signature, index (signature)}{#if index > 0}<br />{/if}<code
						>{signature}</code
					>{/each}
			</h3>
			<p><Prose text={helper.body} /></p>
			<figure class="demo">
				<figcaption><code>split={"{"}{helper.demo.code}{"}"}</code></figcaption>
				<Resizable width={240} label="Resize the {helper.id} example">
					<div class="demo-text">
						<MiddleEllipsis text={helper.demo.text} split={helper.demo.split} />
					</div>
				</Resizable>
			</figure>
			{#if helper.options.length > 0}
				<OptionTable rows={helper.options} caption="Options of {helper.id}" />
			{/if}
		</section>
	{/each}
	<section class="helper" aria-labelledby="custom-split">
		<h3 id="custom-split">Your own split</h3>
		<p>
			<code>split</code> is a function of the text. It returns the UTF-16 offset where the end
			begins, as string methods like <code>lastIndexOf</code> do, or
			<code>{"{ head, end, ratio }"}</code>. An offset inside a character moves to its beginning,
			so <code>(text) =&gt; text.lastIndexOf("/")</code> is a valid split.
		</p>
		<OptionTable rows={indices} caption="Fields of the object a split returns" label="Field" />
	</section>
</section>

<style>
	h1 {
		margin: 0 0 0.5rem;
		font-size: 2.25rem;
		letter-spacing: -0.02em;
	}

	.lead {
		margin: 0 0 1rem;
		font-size: 1.1rem;
		color: var(--text-muted);
	}

	.group {
		margin: 3.5rem 0 0;
		padding-bottom: 0.5rem;
		border-bottom: 1px solid var(--border);
		font-size: 0.75rem;
		font-weight: 600;
		letter-spacing: 0.05em;
		text-transform: uppercase;
		color: var(--accent-text);
	}

	section {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		margin-top: 2.5rem;
	}

	/* A helper within the split helpers, closer to the text around it. */
	section.helper {
		gap: 0.75rem;
		margin-top: 1.5rem;
	}

	h2 {
		margin: 0;
		font-size: 1.4rem;
		letter-spacing: -0.01em;
	}

	h3 {
		margin: 0;
		font-size: 1rem;
		line-height: 1.8;
	}

	section p,
	section ul {
		margin: 0;
	}

	section > p {
		color: var(--text-muted);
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

	.demo {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		margin: 0;
	}

	.card-title {
		font-size: 1.05rem;
		font-weight: 600;
		line-height: 1.35;
	}

	figcaption {
		font-size: 0.85rem;
		color: var(--text-muted);
	}
</style>
