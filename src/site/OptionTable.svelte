<!--
	@component
	A table of options or props: name, type, default and description, which turns into a card per
	row on phones. Code in descriptions is written in backticks.
-->
<script lang="ts" module>
	interface OptionRow {
		name: string;
		type: string;
		/** The default, or "—" for none. */
		fallback: string;
		/** The description, with code in backticks. */
		body: string;
	}

	export type { OptionRow };
</script>

<script lang="ts">
	import Prose from "./Prose.svelte";

	let {
		rows,
		caption,
		label = "Option",
	}: {
		rows: OptionRow[];
		/** Describes the table to screen readers. */
		caption: string;
		/** The heading of the name column. */
		label?: string;
	} = $props();
</script>

<div class="table-wrap">
	<table>
		<caption class="visually-hidden">{caption}</caption>
		<thead>
			<tr><th>{label}</th><th>Type</th><th>Default</th><th>Description</th></tr>
		</thead>
		<tbody>
			{#each rows as row (row.name)}
				<tr>
					<td class="name"><code>{row.name}</code></td>
					<td class="type"><code>{row.type}</code></td>
					<td class="fallback" class:none={row.fallback === "—"}><code>{row.fallback}</code></td>
					<td class="body"><Prose text={row.body} /></td>
				</tr>
			{/each}
		</tbody>
	</table>
</div>

<style>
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
