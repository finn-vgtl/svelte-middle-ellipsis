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

const TRUNCATED_EXAMPLE = `<script lang="ts">
	import { MiddleEllipsis } from "svelte-middle-ellipsis";

	let { path }: { path: string } = $props();
	let truncated = $state(false);
</script>

<MiddleEllipsis text={path} showTitle={false} bind:truncated />
{#if truncated}
	<button type="button">Show full path</button>
{/if}`;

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

<!-- The ellipsis after the first third, at every width -->
<MiddleEllipsis text={hash} split={ratio(1 / 3)} />`;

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
	QUICK_START,
	SPLIT_EXAMPLE,
	TRUNCATED_EXAMPLE,
};
