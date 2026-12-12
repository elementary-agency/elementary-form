import { registerBlockType } from '@wordpress/blocks';
import metadata from './block.json';
import Edit from './edit';
import './style.scss';
import './editor.scss';

const formBlockIcon = (
	<svg
		viewBox="0 0 24 24"
		fill="none"
		xmlns="http://www.w3.org/2000/svg"
		aria-hidden="true"
	>
		<rect
			x="3.5"
			y="3.5"
			width="17"
			height="17"
			rx="2.5"
			stroke="currentColor"
			strokeWidth="1.6"
		/>
		<path
			d="M7 8H12.5"
			stroke="currentColor"
			strokeWidth="1.6"
			strokeLinecap="round"
		/>
		<rect
			x="7"
			y="10.5"
			width="10"
			height="2.75"
			rx="0.8"
			stroke="currentColor"
			strokeWidth="1.3"
		/>
		<rect
			x="7"
			y="15.5"
			width="6.25"
			height="2.25"
			rx="1"
			fill="currentColor"
		/>
	</svg>
);

registerBlockType( metadata.name, {
	icon: formBlockIcon,
	edit: Edit,
	save: () => null,
} );