# svelte-middle-ellipsis

Middle ellipsis for Svelte 5. Truncates long text in the middle and keeps the end in view, so file names keep their extension and IDs keep their last digits.

```
quarterly-report-final-version-2.pdf  →  quarterly-report-fi…-2.pdf
```

The usual CSS approach puts the start in a flex item with `text-overflow: ellipsis` before an end that never shrinks, as the [`MiddleEllipsis` component in Proton's web clients](https://github.com/ProtonMail/WebClients/blob/main/packages/components/components/ellipsis/MiddleEllipsis.tsx) does. It leaves a gap: the ellipsis follows the last character that fits, and the rest of the start stays empty, up to almost a character wide. This component measures the text in its own font instead and cuts it to the most whole characters that fit together with the ellipsis and the end, so the ellipsis sits right against the end at any width.

**[Documentation and live demo →](https://middle-ellipsis.finn-vgtl.dev)**

## Installation

```sh
npm install svelte-middle-ellipsis
```

Requires Svelte `^5.7.0`.

## Usage

```svelte
<script lang="ts">
	import { MiddleEllipsis, tail } from "svelte-middle-ellipsis";
</script>

<div style="width: 12rem">
	<MiddleEllipsis text="quarterly-report-final-version-2.pdf" split={tail(8)} />
</div>
```

The component is an inline flex box with `max-width: 100%`. Constrain its container, or give it a `max-width` of its own, and it truncates when the text runs out of room. Font, size and colour are inherited. To let it wrap over several lines first, see [Multiple lines](#multiple-lines).

- **Split** — `split` decides what stays visible: the last six characters by default. See [Split helpers](#split-helpers).
- **Tooltip** — while the text is truncated, the full text is shown in the native tooltip. Bring your own with a tooltip [attachment](#attachments) that reads `title`, or set `showTitle={false}` and read `bind:truncated`.
- **Accessibility** — screen readers read the full text once, as one word. The drawn text is hidden from them.
- **Selection** — truncated or not, the text is selected as a whole: dragging over any of it selects all of it, and copying gives exactly the full text.
- **Characters** — `head` and `tail` count grapheme clusters, so an emoji, a flag or a letter with an accent is never cut in half.
- **Direction** — `dir="auto"` by default, so right-to-left text keeps its end on the left, and left-to-right text stays left-to-right on a right-to-left page. Only pass a `dir` that matches the text: forcing `dir="rtl"` on Latin text puts its end on the left.
- **Long ends** — with `tail`, when the end and the ellipsis alone are wider than the space, the start disappears and the end loses its beginning, so the ellipsis stays in front of it: `…ge.svelte`.
- **SSR** — the server sends the full text, truncated at its end by `text-overflow: ellipsis`, or on its last line by `line-clamp` with `lines`. Cutting it in the middle and `truncated` wait for the browser to measure it.

## Props

| Prop        | Type            | Default   | Description                                                                         |
| ----------- | --------------- | --------- | ----------------------------------------------------------------------------------- |
| `text`      | `string`        | —         | The text to display, with whitespace preserved. Required.                           |
| `split`     | `SplitFunction` | `tail(6)` | What stays visible: the end, a head, or where the ellipsis settles. See below.      |
| `showTitle` | `boolean`       | `true`    | Shows the full text in the native tooltip while truncated. A `title` you pass wins. |
| `truncated` | `boolean`       | `false`   | Bindable, read-only. Whether the text is currently truncated.                       |
| `lines`     | `number`        | `1`       | How many lines the text may wrap over before it is cut in the middle.               |

All other attributes (`class`, `style`, `id`, `data-*`, event handlers) and [attachments](#attachments) are forwarded to the host `<span>`. Prop types are exported as `MiddleEllipsisProps`, `SplitFunction` and `SplitIndices`, and the helpers' options as `HeadOptions` and `TailOptions`.

## Split helpers

```svelte
<script lang="ts">
	import { fileName, head, MiddleEllipsis, ratio, tail } from "svelte-middle-ellipsis";
</script>

<!-- "quarterly-report-fin…sion-2.pdf": the last ten characters -->
<MiddleEllipsis text={file} split={tail(10)} />

<!-- "src/routes/settings/…/+page.svelte": the file name of a path -->
<MiddleEllipsis text={path} split={tail("/")} />

<!-- "quarterly-report…-2.pdf": the extension and two characters before it -->
<MiddleEllipsis text={file} split={fileName({ before: 2 })} />

<!-- "INV-…EXAMPLE-CORP": the prefix up to the first "-", kept as long as it fits -->
<MiddleEllipsis text={id} split={head("-")} />

<!-- "sha256:9f86d08…0f00a08": the ellipsis after the first two thirds, at every width -->
<MiddleEllipsis text={hash} split={ratio(2 / 3)} />
```

- `tail(count)` keeps the last `count` characters, and `tail(delimiter, options)` everything from the last `delimiter` on, the delimiter included. The middle goes first, then the end, so the ellipsis sits right before the end. `tail(0)` truncates at the end.
- `fileName(options)` keeps the extension, from the last `.` of the file name. It looks past `/` and `\` in paths, keeps only the last extension of `backup.tar.gz`, and treats `.bashrc` as a name without one.
- `head(count, options)` keeps the first `count` characters, and `head(delimiter, options)` everything up to and including the first `delimiter`. Everything after the head is cut at its beginning, so the ellipsis sits right after the head. Once nothing else is left, the head is cut at its end, like plain `text-overflow: ellipsis`: `src/…+page.svelte`, `src/…`, `sr…`. Pass `ratio` to have the ellipsis settle at a fraction of the width instead, after which both sides shrink: `head("/", { ratio: 0.5 })` keeps the head until it reaches the middle. Do that when many texts share the head, as paths in one folder do, so they don't all narrow to the same `src/…`.
- `ratio(fraction)` keeps the ellipsis at `fraction` of the width, from the start of the text, at every width: `0.5` in the middle, `2 / 3` after the first two thirds. Both sides shrink as the space narrows. Clamped to `0`–`1`.
- `tail` with a delimiter and `fileName` take `before`, characters before the delimiter or extension that stay visible too.
- With a delimiter, `head`, `tail` and `fileName` take `otherwise`, the split for text without the delimiter or extension, such as `tail("/", { otherwise: tail(6) })`. Without it, that text is truncated at its end.
- Counts are in user-perceived characters, so an emoji or a flag counts as one.

### Your own split

`split` is a function of the text. It returns the UTF-16 offset where the end begins, as string methods like `lastIndexOf` do, or `{ head, end, ratio }`. An offset inside a character moves to its beginning. With a head or a ratio, the end is not kept. A missing, negative or non-finite end means no end, so `(text) => text.lastIndexOf("/")` truncates text without a `/` at its end.

```svelte
<MiddleEllipsis text={id} split={(text) => ({ head: text.indexOf(":") + 1, ratio: 0.4 })} />
```

## Multiple lines

Pass `lines` to let the text wrap over that many lines before it is cut in the middle:

```svelte
<!-- A card title over up to two lines that keeps its date -->
<MiddleEllipsis text={title} split={tail(10)} lines={2} />
```

- The ellipsis goes on the last line, right before the end, and stays on the end's line. When the end alone needs more than `lines` lines, it loses its beginning, as on one line.
- With `head`, the ellipsis goes right after the head, and what follows is cut at its beginning.
- The component is block-level and takes its width from its container. The text wraps at spaces, and anywhere else a line has no room, so paths and URLs wrap too.
- `ratio`, as a split of its own or as an option of `head`, is ignored.
- Before the browser measures it, as when rendered on the server, the text is clamped to `lines` lines with `line-clamp`, cut at its end.

## Attachments

Attachments (`{@attach}`, Svelte 5.29 or later) are forwarded to the host `<span>`, so tooltip, popover and observer attachments work on the component as on any element.

That makes the tooltip bring-your-own: while the text is truncated, the component sets `title` to the full text, and a tooltip attachment that reads `title` shows it in its own style. To keep the browser from showing its native tooltip as well, the attachment takes the `title` off while the element is hovered and puts it back afterwards:

```svelte
<script lang="ts">
	import { MiddleEllipsis, tail } from "svelte-middle-ellipsis";
	import { tooltip } from "./tooltip";
</script>

<MiddleEllipsis text={file} split={tail(8)} {@attach tooltip} />
```

## Development

```sh
pnpm install
pnpm dev       # demo site
pnpm test      # browser tests via Vitest and Playwright
pnpm check     # type-check
pnpm lint      # Biome
pnpm package   # build the library into dist/
pnpm check:svelte-floor # check dist/ against the lowest supported Svelte
pnpm changelog # draft the next version's changelog entries
```

See [CHANGELOG.md](CHANGELOG.md) for what changed in each release.

## License

MIT. See [LICENSE](LICENSE).
