/** @type {import('tailwindcss').Config} */
export default {
	content: ['./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}'],
	darkMode: 'class',
	theme: {
		extend: {
			colors: {
				'background-light': 'var(--paper)',
				'surface-light': '#ffffff',
				'primary-light': '#ff5e6c', // Coral Pink
				'secondary-light': '#feb300', // Sleuthe Yellow
				'accent-light': '#ffaaab', // Pink Leaf
				'text-light': 'var(--ink)',

				'background-dark': 'var(--paper)',
				'surface-dark': '#1e1e1e', // Slightly lighter dark
				'primary-dark': '#ff5e6c', // Coral Pink
				'secondary-dark': '#feb300', // Sleuthe Yellow
				'accent-dark': '#ffaaab', // Pink Leaf
				'text-dark': 'var(--ink)',
			},
			fontFamily: {
				sans: [
					'system-ui',
					'-apple-system',
					'BlinkMacSystemFont',
					'sans-serif',
				],
				serif: ['Georgia', 'serif'],
			},
		},
	},
	plugins: [
		require('@tailwindcss/typography'),
	],
};