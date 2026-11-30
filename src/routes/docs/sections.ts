interface DocSection {
	title: string;
	items: { id: string; title: string }[];
}

const DOC_SECTIONS: DocSection[] = [
	{
		title: "Getting started",
		items: [
			{ id: "installation", title: "Installation" },
			{ id: "quick-start", title: "Quick start" },
			{ id: "truncated", title: "Reading truncated" },
			{ id: "behaviour", title: "Behaviour" },
		],
	},
	{
		title: "Guides",
		items: [
			{ id: "choosing", title: "Choosing what stays visible" },
			{ id: "lines", title: "Multiple lines" },
			{ id: "attachments", title: "Attachments" },
		],
	},
	{
		title: "API reference",
		items: [
			{ id: "props", title: "Props" },
			{ id: "tail", title: "tail" },
			{ id: "fileName", title: "fileName" },
			{ id: "head", title: "head" },
			{ id: "ratio", title: "ratio" },
			{ id: "custom-split", title: "Your own split" },
		],
	},
];

export type { DocSection };
export { DOC_SECTIONS };
