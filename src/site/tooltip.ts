import type { Attachment } from "svelte/attachments";

/**
 * Shows the element's `title` in a tooltip of its own instead of the native one, so it works with
 * any `title`, like the one MiddleEllipsis sets while the text is truncated.
 */
export const tooltip: Attachment<HTMLElement> = (element) => {
	const tip = document.createElement("div");
	tip.className = "tooltip";
	tip.setAttribute("role", "tooltip");
	let text: string | null = null;

	// Takes the title while hovered, so the browser doesn't show its own tooltip as well, and
	// follows it if it changes meanwhile.
	const take = () => {
		const title = element.getAttribute("title");
		if (title === null) return;
		text = title;
		element.removeAttribute("title");
		tip.textContent = text;
		document.body.append(tip);
		const { left, bottom } = element.getBoundingClientRect();
		const maxLeft = document.documentElement.clientWidth - tip.offsetWidth - 8;
		tip.style.left = `${Math.max(8, Math.min(left, maxLeft))}px`;
		tip.style.top = `${bottom + 6}px`;
	};
	const observer = new MutationObserver(take);

	const show = () => {
		take();
		observer.observe(element, { attributeFilter: ["title"] });
	};
	const hide = () => {
		observer.disconnect();
		tip.remove();
		if (text !== null) element.setAttribute("title", text);
		text = null;
	};
	const onKeydown = (event: KeyboardEvent) => {
		if (event.key === "Escape") tip.remove();
	};

	element.addEventListener("pointerenter", show);
	element.addEventListener("pointerleave", hide);
	document.addEventListener("keydown", onKeydown);
	return () => {
		hide();
		element.removeEventListener("pointerenter", show);
		element.removeEventListener("pointerleave", hide);
		document.removeEventListener("keydown", onKeydown);
	};
};
