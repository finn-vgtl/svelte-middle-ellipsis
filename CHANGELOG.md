# Changelog

All notable changes to `svelte-middle-ellipsis` are documented here. The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html). While the major version is `0`, a breaking change bumps the minor version.

## [Unreleased]

### Added

- `MiddleEllipsis`, a component that truncates text in the middle and keeps the last `endChars` characters visible, with the ellipsis directly before them, without the gap `text-overflow: ellipsis` leaves after it. Shows the full text in the native tooltip while truncated, exposes whether it is truncated through `bind:truncated`, and gives screen readers the full text.
- `split` prop, which picks the end from the text itself instead of a fixed number of characters, or keeps a head at the beginning instead. With a head, everything after it is cut at its beginning until the ellipsis is in the middle, and from then on the ellipsis stays in the middle.
- `afterLast(delimiter)` and `fileName()` helpers for `split`, to keep everything after the last `/` of a path or a file's extension, optionally with a few characters before it and a head.

[Unreleased]: https://github.com/finn-vgtl/svelte-middle-ellipsis/commits/main
