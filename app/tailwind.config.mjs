const defaultTheme = require('tailwindcss/defaultTheme')

/** @type {import('tailwindcss').Config} */
export default {
	content: ['./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}'],
	theme: {
		extend: {
			fontFamily: {
				poppins: ["Poppins", ...defaultTheme.fontFamily.sans],
				mono: ["ui-monospace", "SF Mono", "Menlo", "Consolas", "monospace"],
				gummy: ["Sour Gummy", ...defaultTheme.fontFamily.sans],
			},
			colors: {
				beige: {
					base: "#f4f0e5",
					50: "#fcfbf7",
					100: "#f5f0e5",
					200: "#eee5d3",
					300: "#e7dbc0",
					400: "#e0d0ae",
					500: "#c9bb9c",
					600: "#b3a68b",
					700: "#9c9179",
					800: "#867c68",
					900: "#363127"
				},
				// what things mean, instead of how they look
				primary: "#ffc524",
				highlight: "#ffe9a8",
				success: "#b4f8a0",
				done: { DEFAULT: "#52ac74", dark: "#1c7a43" },
				info: "#fff3cc",
				error: { DEFAULT: "#ffb8c4", dark: "#c8102e" },
				accent: { DEFAULT: "#d9c7ff", dark: "#7a37ff" },
				code: { DEFAULT: "#0d1116", text: "#e6edf3", muted: "#9aa4b2", line: "#7d8590" },
			},
			// one depth for each size: panels, cards and buttons, small controls
			boxShadow: {
				panel: "8px 8px 0 black",
				card: "5px 5px 0 black",
				control: "3px 3px 0 black",
			},
		},
	},
	plugins: [],
}
