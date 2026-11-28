import adapter from "@sveltejs/adapter-static";
import { sveltekit } from "@sveltejs/kit/vite";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

export default defineConfig({
	plugins: [
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes("node_modules") ? undefined : true,
			},

			// Deployed to GitHub Pages as a static site. The workflow sets BASE_PATH to the Pages base
			// path: empty on the custom domain, the repository path (e.g. /svelte-middle-ellipsis) without one.
			// Locally the site is served from the root.
			adapter: adapter({ fallback: "404.html" }),
			paths: {
				base: (process.env.BASE_PATH ?? "") as "" | `/${string}`,
			},
		}),
	],
	test: {
		include: ["src/**/*.test.ts"],
		// Truncation depends on real text layout, which simulated DOMs do not do. Engines place the
		// ellipsis and shape text differently, so the tests run in all three.
		browser: {
			enabled: true,
			headless: true,
			provider: playwright(),
			instances: [
				{ browser: "chromium" },
				{ browser: "firefox" },
				{ browser: "webkit" },
			],
		},
		coverage: {
			provider: "v8",
			include: ["src/lib/**"],
		},
	},
});
