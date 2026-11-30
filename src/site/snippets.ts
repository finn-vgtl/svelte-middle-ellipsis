const PACKAGE = "svelte-middle-ellipsis";

const INSTALL_COMMANDS = {
	npm: `npm install ${PACKAGE}`,
	pnpm: `pnpm add ${PACKAGE}`,
	yarn: `yarn add ${PACKAGE}`,
	bun: `bun add ${PACKAGE}`,
} as const;

type PackageManager = keyof typeof INSTALL_COMMANDS;

const QUICK_START = `<script lang="ts">
	import { MiddleEllipsis, tail } from "svelte-middle-ellipsis";
</script>

<div style="width: 12rem">
	<MiddleEllipsis
		text="quarterly-report-final-version-2.pdf"
		split={tail(8)}
	/>
</div>`;

const LIST_EXAMPLE = `<script lang="ts">
	import { MiddleEllipsis, tail } from "svelte-middle-ellipsis";

	let { files }: { files: string[] } = $props();
</script>

<ul style="max-width: 24rem">
	{#each files as file (file)}
		<li><MiddleEllipsis text={file} split={tail(8)} /></li>
	{/each}
</ul>`;

/** The playground's settings as code, importing the helper its split uses. */
const playgroundCode = (text: string, split: string, width: number) => {
	const helper = split.slice(0, split.indexOf("("));
	const value = /["{]/.test(text) ? `{${JSON.stringify(text)}}` : `"${text}"`;
	return `<script lang="ts">
	import { MiddleEllipsis, ${helper} } from "svelte-middle-ellipsis";
</script>

<div style="width: ${width}px">
	<MiddleEllipsis
		text=${value}
		split={${split}}
	/>
</div>`;
};

const SPLIT_EXAMPLE = `<script lang="ts">
	import {
		fileName,
		head,
		MiddleEllipsis,
		ratio,
		tail,
	} from "svelte-middle-ellipsis";
</script>

<!-- The file name of a path, or the last 6 characters without a "/" -->
<MiddleEllipsis
	text={path}
	split={tail("/", { otherwise: tail(6) })}
/>

<!-- The extension and two characters before it -->
<MiddleEllipsis text={file} split={fileName({ before: 2 })} />

<!-- The prefix up to the first "-", kept as long as it fits -->
<MiddleEllipsis text={id} split={head("-")} />

<!-- The ellipsis after the first two thirds, at every width -->
<MiddleEllipsis text={hash} split={ratio(2 / 3)} />`;

const LINES_EXAMPLE = `<script lang="ts">
	import { MiddleEllipsis, tail } from "svelte-middle-ellipsis";
</script>

<!-- A card title over up to two lines that keeps its date -->
<h3 class="card-title">
	<MiddleEllipsis text={title} split={tail(10)} lines={2} />
</h3>

<!-- A path in a narrow sidebar that keeps its file name -->
<nav style="width: 10rem">
	<MiddleEllipsis text={path} split={tail("/")} lines={2} />
</nav>`;

const ATTACHMENT_EXAMPLE = `<script lang="ts">
	import { MiddleEllipsis, tail } from "svelte-middle-ellipsis";
	import { tooltip } from "./tooltip";

	let { files }: { files: string[] } = $props();
</script>

<ul>
	{#each files as file (file)}
		<li>
			<MiddleEllipsis text={file} split={tail(8)} {@attach tooltip} />
		</li>
	{/each}
</ul>`;

export type { PackageManager };
export {
	ATTACHMENT_EXAMPLE,
	INSTALL_COMMANDS,
	LINES_EXAMPLE,
	LIST_EXAMPLE,
	playgroundCode,
	QUICK_START,
	SPLIT_EXAMPLE,
};
