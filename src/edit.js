import { __, sprintf } from '@wordpress/i18n';
import { useState, useEffect, useMemo, useCallback } from '@wordpress/element';
import { useSelect } from '@wordpress/data';
import apiFetch from '@wordpress/api-fetch';
import {
	useBlockProps,
	InspectorControls,
	BlockControls,
} from '@wordpress/block-editor';
import * as wpComponents from '@wordpress/components';

const {
	PanelBody,
	SelectControl,
	RangeControl,
	TextControl,
	Button,
	Dropdown,
	ColorIndicator,
	ColorPalette,
	Spinner,
	ToolbarGroup,
	ToolbarButton,
	Notice,
} = wpComponents;

const UnitControl =
	wpComponents.UnitControl || wpComponents.__experimentalUnitControl;

const FONT_UNITS = [
	{ value: 'px', label: 'px', default: 15 },
	{ value: 'rem', label: 'rem', default: 1 },
	{ value: 'em', label: 'em', default: 1 },
];

const LETTER_SPACING_UNITS = [
	{ value: 'px', label: 'px', default: 0 },
	{ value: 'em', label: 'em', default: 0 },
	{ value: 'rem', label: 'rem', default: 0 },
];

const FONT_WEIGHT_OPTIONS = [
	{ label: __( 'Default', 'elementary-form' ), value: '' },
	{ label: '300 (Light)', value: '300' },
	{ label: '400 (Regular)', value: '400' },
	{ label: '500 (Medium)', value: '500' },
	{ label: '600 (Semi-Bold)', value: '600' },
	{ label: '700 (Bold)', value: '700' },
	{ label: '800 (Extra-Bold)', value: '800' },
	{ label: '900 (Black)', value: '900' },
];

const FONT_STYLE_OPTIONS = [
	{ label: __( 'Default', 'elementary-form' ), value: '' },
	{ label: __( 'Normal', 'elementary-form' ), value: 'normal' },
	{ label: __( 'Italic', 'elementary-form' ), value: 'italic' },
];

const TEXT_TRANSFORM_OPTIONS = [
	{ label: __( 'Default', 'elementary-form' ), value: '' },
	{ label: __( 'None', 'elementary-form' ), value: 'none' },
	{ label: __( 'UPPERCASE', 'elementary-form' ), value: 'uppercase' },
	{ label: __( 'lowercase', 'elementary-form' ), value: 'lowercase' },
	{ label: __( 'Capitalize', 'elementary-form' ), value: 'capitalize' },
];

const SYSTEM_FONT_OPTIONS = [
	{
		label: __( 'System Sans-Serif', 'elementary-form' ),
		value: 'system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif',
	},
	{
		label: __( 'Classic Serif', 'elementary-form' ),
		value: 'Georgia, Cambria, Times New Roman, Times, serif',
	},
	{
		label: __( 'System Monospace', 'elementary-form' ),
		value: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
	},
];

const WP_DEFAULT_COLORS = [
	{ name: __( 'Black', 'elementary-form' ), color: '#000000' },
	{ name: __( 'Cyan bluish gray', 'elementary-form' ), color: '#abb8c3' },
	{ name: __( 'White', 'elementary-form' ), color: '#ffffff' },
	{ name: __( 'Pale pink', 'elementary-form' ), color: '#f78da7' },
	{ name: __( 'Vivid red', 'elementary-form' ), color: '#cf2e2e' },
	{ name: __( 'Luminous vivid orange', 'elementary-form' ), color: '#ff6900' },
	{ name: __( 'Luminous vivid amber', 'elementary-form' ), color: '#fcb900' },
	{ name: __( 'Light green cyan', 'elementary-form' ), color: '#7bdcb5' },
	{ name: __( 'Vivid green cyan', 'elementary-form' ), color: '#00d084' },
	{ name: __( 'Pale cyan blue', 'elementary-form' ), color: '#8ed1fc' },
	{ name: __( 'Vivid cyan blue', 'elementary-form' ), color: '#0693e3' },
	{ name: __( 'Vivid purple', 'elementary-form' ), color: '#9b51e0' },
];

function normalizeColorList( list ) {
	if ( ! Array.isArray( list ) ) {
		return [];
	}

	return list
		.filter(
			( item ) =>
				item &&
				typeof item === 'object' &&
				typeof item.color === 'string' &&
				item.color.trim() !== ''
		)
		.map( ( item ) => ( {
			name: item.name || item.slug || item.color,
			color: item.color,
		} ) );
}

function extractColorPalettes( settings ) {
	if ( ! settings || typeof settings !== 'object' ) {
		return [
			{
				name: __( 'Default', 'elementary-form' ),
				colors: WP_DEFAULT_COLORS,
			},
		];
	}

	const paletteGroup =
		settings?.color?.palette ||
		settings?.__experimentalFeatures?.color?.palette;

	const themeList = normalizeColorList(
		Array.isArray( paletteGroup?.theme ) && paletteGroup.theme.length > 0
			? paletteGroup.theme
			: settings.colors
	);
	const customList = normalizeColorList( paletteGroup?.custom );
	const defaultList = normalizeColorList(
		Array.isArray( paletteGroup?.default ) && paletteGroup.default.length > 0
			? paletteGroup.default
			: WP_DEFAULT_COLORS
	);

	const groups = [];

	if ( themeList.length > 0 ) {
		groups.push( {
			name: __( 'Theme', 'elementary-form' ),
			colors: themeList,
		} );
	}

	if ( customList.length > 0 ) {
		groups.push( {
			name: __( 'Custom', 'elementary-form' ),
			colors: customList,
		} );
	}

	if ( defaultList.length > 0 ) {
		groups.push( {
			name: __( 'Default', 'elementary-form' ),
			colors: defaultList,
		} );
	}

	return groups;
}

function resolveFontOptionValue( item ) {
	if ( ! item || typeof item !== 'object' ) {
		return '';
	}

	if (
		typeof item.slug === 'string' &&
		/^[a-zA-Z0-9_-]+$/.test( item.slug.trim() )
	) {
		return `var(--wp--preset--font-family--${ item.slug.trim() })`;
	}

	if ( typeof item.fontFamily === 'string' ) {
		const cleaned = item.fontFamily
			.replace( /["']/g, '' )
			.replace( /\s+/g, ' ' )
			.trim();
		if ( cleaned && /^[a-zA-Z0-9\s,\-_]+$/.test( cleaned ) ) {
			return cleaned;
		}
	}

	return '';
}

function extractFontFamilyOptions( settings ) {
	const options = [
		{
			label: __( 'Default (Site Font)', 'elementary-form' ),
			value: '',
		},
	];
	const seen = new Set( [ '' ] );

	const appendList = ( list, badge ) => {
		if ( ! Array.isArray( list ) ) {
			return;
		}
		list.forEach( ( item ) => {
			const val = resolveFontOptionValue( item );
			if ( ! val || seen.has( val ) ) {
				return;
			}
			seen.add( val );
			const rawName = ( item.name || item.slug || val ).trim();
			options.push( {
				label: badge ? `${ rawName } (${ badge })` : rawName,
				value: val,
			} );
		} );
	};

	const modernFamilies = settings?.typography?.fontFamilies;
	const legacyFamilies =
		settings?.__experimentalFeatures?.typography?.fontFamilies;
	const source = modernFamilies || legacyFamilies;

	if ( Array.isArray( source ) ) {
		appendList( source, '' );
	} else if ( source && typeof source === 'object' ) {
		appendList( source.custom, __( 'Font Library', 'elementary-form' ) );
		appendList( source.theme, __( 'Theme', 'elementary-form' ) );
		appendList( source.default, __( 'Core', 'elementary-form' ) );
	}

	if ( Array.isArray( settings?.fontFamilies ) ) {
		appendList( settings.fontFamilies, '' );
	}

	SYSTEM_FONT_OPTIONS.forEach( ( sysFont ) => {
		if ( ! seen.has( sysFont.value ) ) {
			seen.add( sysFont.value );
			options.push( sysFont );
		}
	} );

	return options;
}

function buildEditorWrapperContext( attributes, siteFontFamily ) {
	const classes = [ 'ef-wrapper' ];
	const style = {};

	if ( siteFontFamily ) {
		style[ '--ef-site-ff' ] = siteFontFamily;
	}

	if ( attributes.formColumns === '2' ) {
		classes.push( 'ef-cols-2' );
	}

	const widthMode = attributes.buttonWidthMode || 'auto';
	if ( widthMode === 'full' ) {
		classes.push( 'ef-btn-width-full' );
	} else if ( widthMode === 'custom' ) {
		classes.push( 'ef-btn-width-custom' );
		if (
			typeof attributes.buttonMinWidth === 'number' &&
			attributes.buttonMinWidth >= 0
		) {
			style[ '--ef-btn-min-w' ] = `${ attributes.buttonMinWidth }px`;
		}
	}

	const btnAlign = [ 'left', 'center', 'right' ].includes(
		attributes.buttonAlign
	)
		? attributes.buttonAlign
		: 'left';
	classes.push( `ef-btn-align-${ btnAlign }` );

	const stringVarMap = {
		labelFontFamily: '--ef-label-ff',
		labelFontSize: '--ef-label-fs',
		labelFontWeight: '--ef-label-fw',
		labelFontStyle: '--ef-label-fst',
		labelLineHeight: '--ef-label-lh',
		labelLetterSpacing: '--ef-label-ls',
		labelTransform: '--ef-label-tt',
		labelColor: '--ef-label-color',
		inputFontFamily: '--ef-input-ff',
		inputFontSize: '--ef-input-fs',
		inputFontWeight: '--ef-input-fw',
		inputFontStyle: '--ef-input-fst',
		inputLineHeight: '--ef-input-lh',
		inputLetterSpacing: '--ef-input-ls',
		inputTransform: '--ef-input-tt',
		inputTextColor: '--ef-input-color',
		inputPlaceholderColor: '--ef-placeholder-color',
		inputBgColor: '--ef-input-bg',
		inputBorderColor: '--ef-input-border-color',
		inputFocusTextColor: '--ef-focus-color',
		inputFocusBgColor: '--ef-focus-bg',
		inputFocusBorderColor: '--ef-focus-border-color',
		inputFocusRingColor: '--ef-focus-ring-color',
		accentColor: '--ef-accent-color',
		optionTextColor: '--ef-option-color',
		buttonFontFamily: '--ef-btn-ff',
		buttonFontSize: '--ef-btn-fs',
		buttonFontWeight: '--ef-btn-fw',
		buttonFontStyle: '--ef-btn-fst',
		buttonLineHeight: '--ef-btn-lh',
		buttonLetterSpacing: '--ef-btn-ls',
		buttonTransform: '--ef-btn-tt',
		buttonTextColor: '--ef-btn-color',
		buttonBgColor: '--ef-btn-bg',
		buttonBorderColor: '--ef-btn-border-color',
		buttonHoverTextColor: '--ef-btn-hover-color',
		buttonHoverBgColor: '--ef-btn-hover-bg',
		buttonHoverBorderColor: '--ef-btn-hover-border-color',
		noticeFontFamily: '--ef-notice-ff',
		fieldErrorFontSize: '--ef-tip-fs',
		fieldErrorColor: '--ef-tip-color',
		fieldErrorBorderColor: '--ef-invalid-border',
		noticeFontSize: '--ef-notice-fs',
		successTextColor: '--ef-success-color',
		successBgColor: '--ef-success-bg',
		successBorderColor: '--ef-success-border',
		errorTextColor: '--ef-error-color',
		errorBgColor: '--ef-error-bg',
		errorBorderColor: '--ef-error-border',
	};

	Object.entries( stringVarMap ).forEach( ( [ attrKey, cssVar ] ) => {
		const raw = attributes[ attrKey ];
		if ( typeof raw === 'string' && raw.trim() !== '' ) {
			const trimmed = raw.trim();
			if ( ! /[;{}<>\\]/.test( trimmed ) ) {
				style[ cssVar ] = /^\d+(\.\d+)?$/.test( trimmed ) &&
					cssVar.endsWith( '-fs' )
					? `${ trimmed }px`
					: trimmed;
			}
		}
	} );

	const pxVarMap = {
		fieldGap: '--ef-field-gap',
		columnGap: '--ef-col-gap',
		labelSpacing: '--ef-label-gap',
		inputBorderWidth: '--ef-input-bw',
		inputBorderRadius: '--ef-input-radius',
		inputPaddingY: '--ef-input-py',
		inputPaddingX: '--ef-input-px',
		inputFocusRingWidth: '--ef-focus-ring-w',
		textareaMinHeight: '--ef-textarea-min-h',
		buttonBorderWidth: '--ef-btn-bw',
		buttonBorderRadius: '--ef-btn-radius',
		buttonPaddingY: '--ef-btn-py',
		buttonPaddingX: '--ef-btn-px',
		noticeRadius: '--ef-notice-radius',
		noticePaddingY: '--ef-notice-py',
		noticePaddingX: '--ef-notice-px',
	};

	Object.entries( pxVarMap ).forEach( ( [ attrKey, cssVar ] ) => {
		const val = attributes[ attrKey ];
		if ( typeof val === 'number' && val >= 0 ) {
			style[ cssVar ] = `${ val }px`;
		}
	} );

	return {
		className: classes.join( ' ' ),
		style,
	};
}

function buildSimulatedPreviewHtml( rawHtml, previewState ) {
	if ( ! rawHtml || typeof window === 'undefined' || ! window.DOMParser ) {
		return rawHtml || '';
	}

	const parser = new window.DOMParser();
	const doc = parser.parseFromString( rawHtml, 'text/html' );
	const formEl = doc.querySelector( 'form.wpcf7-form' );

	if ( ! formEl ) {
		return rawHtml;
	}

	formEl.setAttribute( 'action', '#' );

	if ( previewState === 'normal' ) {
		return doc.body.innerHTML;
	}

	formEl.classList.remove( 'init', 'sent', 'invalid', 'failed' );

	let responseBox = formEl.querySelector( '.wpcf7-response-output' );
	if ( ! responseBox ) {
		responseBox = doc.createElement( 'div' );
		responseBox.className = 'wpcf7-response-output';
		formEl.appendChild( responseBox );
	}
	responseBox.removeAttribute( 'aria-hidden' );

	if ( previewState === 'success' ) {
		formEl.classList.add( 'sent' );
		formEl.setAttribute( 'data-status', 'sent' );
		responseBox.textContent = __(
			'Thank you for your message. It has been sent.',
			'elementary-form'
		);
	} else if ( previewState === 'error' ) {
		formEl.classList.add( 'invalid' );
		formEl.setAttribute( 'data-status', 'invalid' );
		responseBox.textContent = __(
			'One or more fields have an error. Please check and try again.',
			'elementary-form'
		);

		const wraps = formEl.querySelectorAll( '.wpcf7-form-control-wrap' );
		let markedCount = 0;

		wraps.forEach( ( wrap ) => {
			if ( markedCount >= 2 ) {
				return;
			}
			const field = wrap.querySelector(
				'input:not([type="submit"]):not([type="hidden"]):not([type="checkbox"]):not([type="radio"]), select, textarea'
			);
			if ( ! field ) {
				return;
			}
			field.classList.add( 'wpcf7-not-valid' );
			field.setAttribute( 'aria-invalid', 'true' );

			if ( ! wrap.querySelector( '.wpcf7-not-valid-tip' ) ) {
				const tip = doc.createElement( 'span' );
				tip.className = 'wpcf7-not-valid-tip';
				tip.textContent = __(
					'Please fill out this required field.',
					'elementary-form'
				);
				wrap.appendChild( tip );
			}
			markedCount += 1;
		} );
	}

	return doc.body.innerHTML;
}

function SegmentedSwitch( { label, value, options, onChange } ) {
	return (
		<div className="ef-segmented-wrap">
			{ label && <span className="ef-control-label">{ label }</span> }
			<div
				role="group"
				aria-label={ label || __( 'Toggle options', 'elementary-form' ) }
				className="ef-segmented-group"
			>
				{ options.map( ( opt ) => {
					const isActive = value === opt.value;
					return (
						<Button
							key={ opt.value }
							variant={ isActive ? 'primary' : 'secondary' }
							size="small"
							aria-pressed={ isActive }
							onClick={ () => onChange( opt.value ) }
						>
							{ opt.label }
						</Button>
					);
				} ) }
			</div>
		</div>
	);
}

function ColorRow( { label, value, fallbackHint, colors, onChange } ) {
	return (
		<div className="ef-color-row">
			<Dropdown
				popoverProps={ { placement: 'left-start' } }
				renderToggle={ ( { isOpen, onToggle } ) => (
					<button
						type="button"
						className="ef-color-row__btn"
						onClick={ onToggle }
						aria-expanded={ isOpen }
					>
						<ColorIndicator
							colorValue={ value || fallbackHint || 'transparent' }
						/>
						<span className="ef-color-row__label">{ label }</span>
						{ value && (
							<span className="ef-color-row__badge">
								{ __( 'Custom', 'elementary-form' ) }
							</span>
						) }
					</button>
				) }
				renderContent={ () => (
					<div className="ef-color-popover">
						<ColorPalette
							colors={ colors }
							value={ value || undefined }
							onChange={ ( next ) => onChange( next ? next : '' ) }
							enableAlpha={ true }
							clearable={ true }
						/>
					</div>
				) }
			/>
		</div>
	);
}

function OptionalRangeControl( {
	label,
	value,
	defaultDisplay,
	min,
	max,
	step = 1,
	onChange,
} ) {
	const isSet = typeof value === 'number' && value >= 0;

	return (
		<RangeControl
			__next40pxDefaultSize
			__nextHasNoMarginBottom
			label={ label }
			value={ isSet ? value : defaultDisplay }
			min={ min }
			max={ max }
			step={ step }
			allowReset={ true }
			resetFallbackValue={ -1 }
			onChange={ ( next ) => {
				if ( next === undefined || next === null || next < 0 ) {
					onChange( -1 );
				} else {
					onChange( next );
				}
			} }
		/>
	);
}

function TypographyControls( {
	fontOptions,
	values,
	onChange,
	sizePlaceholder = '15px',
	lineHeightPlaceholder = '1.5',
} ) {
	return (
		<div className="ef-typo-box">
			<SelectControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={ __( 'Font Family', 'elementary-form' ) }
				value={ values.fontFamily }
				options={ fontOptions }
				onChange={ ( val ) => onChange( { fontFamily: val } ) }
			/>

			<div className="ef-grid-2">
				{ UnitControl ? (
					<UnitControl
						__next40pxDefaultSize
						label={ __( 'Font Size', 'elementary-form' ) }
						value={ values.fontSize }
						units={ FONT_UNITS }
						placeholder={ sizePlaceholder }
						onChange={ ( val ) =>
							onChange( { fontSize: val || '' } )
						}
					/>
				) : (
					<TextControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ __( 'Font Size', 'elementary-form' ) }
						value={ values.fontSize }
						placeholder={ sizePlaceholder }
						onChange={ ( val ) => onChange( { fontSize: val } ) }
					/>
				) }

				<SelectControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ __( 'Weight', 'elementary-form' ) }
					value={ values.fontWeight }
					options={ FONT_WEIGHT_OPTIONS }
					onChange={ ( val ) => onChange( { fontWeight: val } ) }
				/>
			</div>

			<div className="ef-grid-2">
				<SelectControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ __( 'Style', 'elementary-form' ) }
					value={ values.fontStyle }
					options={ FONT_STYLE_OPTIONS }
					onChange={ ( val ) => onChange( { fontStyle: val } ) }
				/>

				<SelectControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ __( 'Transform', 'elementary-form' ) }
					value={ values.transform }
					options={ TEXT_TRANSFORM_OPTIONS }
					onChange={ ( val ) => onChange( { transform: val } ) }
				/>
			</div>

			<div className="ef-grid-2">
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ __( 'Line Height', 'elementary-form' ) }
					value={ values.lineHeight }
					placeholder={ lineHeightPlaceholder }
					onChange={ ( val ) => onChange( { lineHeight: val } ) }
				/>

				{ UnitControl ? (
					<UnitControl
						__next40pxDefaultSize
						label={ __( 'Letter Spacing', 'elementary-form' ) }
						value={ values.letterSpacing }
						units={ LETTER_SPACING_UNITS }
						placeholder="0px"
						onChange={ ( val ) =>
							onChange( { letterSpacing: val || '' } )
						}
					/>
				) : (
					<TextControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ __( 'Letter Spacing', 'elementary-form' ) }
						value={ values.letterSpacing }
						placeholder="0px"
						onChange={ ( val ) =>
							onChange( { letterSpacing: val } )
						}
					/>
				) }
			</div>
		</div>
	);
}

export default function Edit( { attributes, setAttributes } ) {
	const {
		formId,
		formColumns,
		fieldGap,
		columnGap,
		labelFontFamily,
		labelFontSize,
		labelFontWeight,
		labelFontStyle,
		labelLineHeight,
		labelLetterSpacing,
		labelTransform,
		labelColor,
		labelSpacing,
		inputFontFamily,
		inputFontSize,
		inputFontWeight,
		inputFontStyle,
		inputLineHeight,
		inputLetterSpacing,
		inputTransform,
		inputTextColor,
		inputPlaceholderColor,
		inputBgColor,
		inputBorderColor,
		inputBorderWidth,
		inputBorderRadius,
		inputPaddingY,
		inputPaddingX,
		inputFocusTextColor,
		inputFocusBgColor,
		inputFocusBorderColor,
		inputFocusRingColor,
		inputFocusRingWidth,
		textareaMinHeight,
		accentColor,
		optionTextColor,
		buttonFontFamily,
		buttonFontSize,
		buttonFontWeight,
		buttonFontStyle,
		buttonLineHeight,
		buttonLetterSpacing,
		buttonTransform,
		buttonWidthMode,
		buttonMinWidth,
		buttonAlign,
		buttonTextColor,
		buttonBgColor,
		buttonBorderColor,
		buttonHoverTextColor,
		buttonHoverBgColor,
		buttonHoverBorderColor,
		buttonBorderWidth,
		buttonBorderRadius,
		buttonPaddingY,
		buttonPaddingX,
		noticeFontFamily,
		fieldErrorFontSize,
		fieldErrorColor,
		fieldErrorBorderColor,
		noticeFontSize,
		noticeRadius,
		noticePaddingY,
		noticePaddingX,
		successTextColor,
		successBgColor,
		successBorderColor,
		errorTextColor,
		errorBgColor,
		errorBorderColor,
	} = attributes;

	const [ formsData, setFormsData ] = useState( {
		loading: true,
		cf7Active: true,
		siteFontFamily: '',
		forms: [],
		error: '',
	} );
	const [ previewHtml, setPreviewHtml ] = useState( '' );
	const [ previewLoading, setPreviewLoading ] = useState( false );
	const [ previewState, setPreviewState ] = useState( 'normal' );
	const [ inputColorTab, setInputColorTab ] = useState( 'normal' );
	const [ buttonColorTab, setButtonColorTab ] = useState( 'normal' );
	const [ noticeColorTab, setNoticeColorTab ] = useState( 'tips' );

	const { colorPalettes, fontOptions } = useSelect( ( select ) => {
		const editor = select( 'core/block-editor' );
		const settings = editor?.getSettings ? editor.getSettings() : {};
		return {
			colorPalettes: extractColorPalettes( settings ),
			fontOptions: extractFontFamilyOptions( settings ),
		};
	}, [] );

	const fetchFormsList = useCallback( () => {
		setFormsData( ( prev ) => ( { ...prev, loading: true, error: '' } ) );
		apiFetch( { path: '/elementary-form/v1/forms' } )
			.then( ( res ) => {
				setFormsData( {
					loading: false,
					cf7Active: Boolean( res?.cf7Active ),
					siteFontFamily: res?.siteFontFamily || '',
					forms: Array.isArray( res?.forms ) ? res.forms : [],
					error: '',
				} );
			} )
			.catch( () => {
				setFormsData( ( prev ) => ( {
					...prev,
					loading: false,
					error: __(
						'Unable to load Contact Form 7 forms.',
						'elementary-form'
					),
				} ) );
			} );
	}, [] );

	useEffect( () => {
		fetchFormsList();
	}, [ fetchFormsList ] );

	useEffect( () => {
		if ( ! formId || formId <= 0 || ! formsData.cf7Active ) {
			setPreviewHtml( '' );
			return;
		}

		let isCancelled = false;
		setPreviewLoading( true );

		apiFetch( { path: `/elementary-form/v1/preview/${ formId }` } )
			.then( ( res ) => {
				if ( ! isCancelled ) {
					setPreviewHtml( res?.html || '' );
					setPreviewLoading( false );
				}
			} )
			.catch( () => {
				if ( ! isCancelled ) {
					setPreviewHtml( '' );
					setPreviewLoading( false );
				}
			} );

		return () => {
			isCancelled = true;
		};
	}, [ formId, formsData.cf7Active ] );

	const simulatedHtml = useMemo(
		() => buildSimulatedPreviewHtml( previewHtml, previewState ),
		[ previewHtml, previewState ]
	);

	const wrapperContext = useMemo(
		() =>
			buildEditorWrapperContext( attributes, formsData.siteFontFamily ),
		[ attributes, formsData.siteFontFamily ]
	);

	const blockProps = useBlockProps( {
		className: wrapperContext.className,
		style: wrapperContext.style,
	} );

	const formSelectOptions = useMemo( () => {
		const base = [
			{
				label: __( '— Select a form —', 'elementary-form' ),
				value: '0',
			},
		];
		formsData.forms.forEach( ( item ) => {
			base.push( {
				label: sprintf(
					/* translators: 1: Form title, 2: Form ID. */
					__( '%1$s (#%2$d)', 'elementary-form' ),
					item.title,
					item.id
				),
				value: String( item.id ),
			} );
		} );
		return base;
	}, [ formsData.forms ] );

	const cf7EditUrl =
		formId > 0
			? `admin.php?page=wpcf7&post=${ formId }&action=edit`
			: 'admin.php?page=wpcf7-new';

	const resetLabelSection = () =>
		setAttributes( {
			labelFontFamily: '',
			labelFontSize: '',
			labelFontWeight: '',
			labelFontStyle: '',
			labelLineHeight: '',
			labelLetterSpacing: '',
			labelTransform: '',
			labelColor: '',
			labelSpacing: -1,
		} );

	const resetInputSection = () =>
		setAttributes( {
			inputFontFamily: '',
			inputFontSize: '',
			inputFontWeight: '',
			inputFontStyle: '',
			inputLineHeight: '',
			inputLetterSpacing: '',
			inputTransform: '',
			inputTextColor: '',
			inputPlaceholderColor: '',
			inputBgColor: '',
			inputBorderColor: '',
			inputBorderWidth: -1,
			inputBorderRadius: -1,
			inputPaddingY: -1,
			inputPaddingX: -1,
			inputFocusTextColor: '',
			inputFocusBgColor: '',
			inputFocusBorderColor: '',
			inputFocusRingColor: '',
			inputFocusRingWidth: -1,
			textareaMinHeight: -1,
			accentColor: '',
			optionTextColor: '',
		} );

	const resetButtonSection = () =>
		setAttributes( {
			buttonFontFamily: '',
			buttonFontSize: '',
			buttonFontWeight: '',
			buttonFontStyle: '',
			buttonLineHeight: '',
			buttonLetterSpacing: '',
			buttonTransform: '',
			buttonWidthMode: 'auto',
			buttonMinWidth: -1,
			buttonAlign: 'left',
			buttonTextColor: '',
			buttonBgColor: '',
			buttonBorderColor: '',
			buttonHoverTextColor: '',
			buttonHoverBgColor: '',
			buttonHoverBorderColor: '',
			buttonBorderWidth: -1,
			buttonBorderRadius: -1,
			buttonPaddingY: -1,
			buttonPaddingX: -1,
		} );

	const resetNoticeSection = () =>
		setAttributes( {
			noticeFontFamily: '',
			fieldErrorFontSize: '',
			fieldErrorColor: '',
			fieldErrorBorderColor: '',
			noticeFontSize: '',
			noticeRadius: -1,
			noticePaddingY: -1,
			noticePaddingX: -1,
			successTextColor: '',
			successBgColor: '',
			successBorderColor: '',
			errorTextColor: '',
			errorBgColor: '',
			errorBorderColor: '',
		} );

	const previewStateOptions = [
		{ label: __( 'Normal', 'elementary-form' ), value: 'normal' },
		{ label: __( 'Error', 'elementary-form' ), value: 'error' },
		{ label: __( 'Success', 'elementary-form' ), value: 'success' },
	];

	return (
		<>
			{ formId > 0 && (
				<BlockControls>
					<ToolbarGroup>
						{ previewStateOptions.map( ( st ) => (
							<ToolbarButton
								key={ st.value }
								isPressed={ previewState === st.value }
								onClick={ () => setPreviewState( st.value ) }
							>
								{ st.label }
							</ToolbarButton>
						) ) }
					</ToolbarGroup>
				</BlockControls>
			) }

			<InspectorControls>
				<PanelBody
					title={ __( 'Form & Grid Layout', 'elementary-form' ) }
					initialOpen={ true }
				>
					<SelectControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ __( 'Select Form', 'elementary-form' ) }
						value={ String( formId || 0 ) }
						options={ formSelectOptions }
						onChange={ ( val ) =>
							setAttributes( {
								formId: parseInt( val, 10 ) || 0,
							} )
						}
					/>

					<div className="ef-inline-actions">
						<Button
							variant="secondary"
							size="small"
							onClick={ fetchFormsList }
							disabled={ formsData.loading }
						>
							{ __( 'Refresh List', 'elementary-form' ) }
						</Button>
						{ formsData.cf7Active && (
							<Button
								variant="tertiary"
								size="small"
								href={ cf7EditUrl }
								target="_blank"
								rel="noopener noreferrer"
							>
								{ formId > 0
									? __( 'Edit in CF7 ↗', 'elementary-form' )
									: __( 'New CF7 Form ↗', 'elementary-form' ) }
							</Button>
						) }
					</div>

					<hr className="ef-divider" />

					<SegmentedSwitch
						label={ __( 'Desktop Field Columns', 'elementary-form' ) }
						value={ formColumns }
						options={ [
							{
								label: __( '1 Column', 'elementary-form' ),
								value: '1',
							},
							{
								label: __(
									'2 Columns (Auto)',
									'elementary-form'
								),
								value: '2',
							},
						] }
						onChange={ ( val ) =>
							setAttributes( { formColumns: val } )
						}
					/>

					<OptionalRangeControl
						label={ __( 'Vertical Row Gap (px)', 'elementary-form' ) }
						value={ fieldGap }
						defaultDisplay={ 18 }
						min={ 0 }
						max={ 80 }
						onChange={ ( val ) =>
							setAttributes( { fieldGap: val } )
						}
					/>

					<OptionalRangeControl
						label={ __(
							'Horizontal Column Gap (px)',
							'elementary-form'
						) }
						value={ columnGap }
						defaultDisplay={ 18 }
						min={ 0 }
						max={ 80 }
						onChange={ ( val ) =>
							setAttributes( { columnGap: val } )
						}
					/>

					<p className="ef-help-note">
						{ __(
							'Tip: You can also wrap specific fields in CF7 using .ef-row, .ef-col-2, .ef-col-3, or .ef-col-full classes.',
							'elementary-form'
						) }
					</p>
				</PanelBody>
			</InspectorControls>

			<InspectorControls group="styles">
				<PanelBody
					title={ __( 'Field Labels', 'elementary-form' ) }
					initialOpen={ true }
				>
					<TypographyControls
						fontOptions={ fontOptions }
						sizePlaceholder="14px"
						lineHeightPlaceholder="1.4"
						values={ {
							fontFamily: labelFontFamily,
							fontSize: labelFontSize,
							fontWeight: labelFontWeight,
							fontStyle: labelFontStyle,
							lineHeight: labelLineHeight,
							letterSpacing: labelLetterSpacing,
							transform: labelTransform,
						} }
						onChange={ ( patch ) => {
							const mapped = {};
							if ( 'fontFamily' in patch ) {
								mapped.labelFontFamily = patch.fontFamily;
							}
							if ( 'fontSize' in patch ) {
								mapped.labelFontSize = patch.fontSize;
							}
							if ( 'fontWeight' in patch ) {
								mapped.labelFontWeight = patch.fontWeight;
							}
							if ( 'fontStyle' in patch ) {
								mapped.labelFontStyle = patch.fontStyle;
							}
							if ( 'lineHeight' in patch ) {
								mapped.labelLineHeight = patch.lineHeight;
							}
							if ( 'letterSpacing' in patch ) {
								mapped.labelLetterSpacing = patch.letterSpacing;
							}
							if ( 'transform' in patch ) {
								mapped.labelTransform = patch.transform;
							}
							setAttributes( mapped );
						} }
					/>

					<div className="ef-color-card">
						<ColorRow
							label={ __( 'Label Text Color', 'elementary-form' ) }
							value={ labelColor }
							fallbackHint="#1f2937"
							colors={ colorPalettes }
							onChange={ ( val ) =>
								setAttributes( { labelColor: val } )
							}
						/>
					</div>

					<OptionalRangeControl
						label={ __(
							'Label to Input Spacing (px)',
							'elementary-form'
						) }
						value={ labelSpacing }
						defaultDisplay={ 6 }
						min={ 0 }
						max={ 32 }
						onChange={ ( val ) =>
							setAttributes( { labelSpacing: val } )
						}
					/>

					<div className="ef-section-reset">
						<Button
							variant="tertiary"
							size="small"
							isDestructive={ true }
							onClick={ resetLabelSection }
						>
							{ __( 'Reset Label Styles', 'elementary-form' ) }
						</Button>
					</div>
				</PanelBody>

				<PanelBody
					title={ __(
						'Inputs, Select & Textarea',
						'elementary-form'
					) }
					initialOpen={ false }
				>
					<TypographyControls
						fontOptions={ fontOptions }
						sizePlaceholder="15px"
						lineHeightPlaceholder="1.5"
						values={ {
							fontFamily: inputFontFamily,
							fontSize: inputFontSize,
							fontWeight: inputFontWeight,
							fontStyle: inputFontStyle,
							lineHeight: inputLineHeight,
							letterSpacing: inputLetterSpacing,
							transform: inputTransform,
						} }
						onChange={ ( patch ) => {
							const mapped = {};
							if ( 'fontFamily' in patch ) {
								mapped.inputFontFamily = patch.fontFamily;
							}
							if ( 'fontSize' in patch ) {
								mapped.inputFontSize = patch.fontSize;
							}
							if ( 'fontWeight' in patch ) {
								mapped.inputFontWeight = patch.fontWeight;
							}
							if ( 'fontStyle' in patch ) {
								mapped.inputFontStyle = patch.fontStyle;
							}
							if ( 'lineHeight' in patch ) {
								mapped.inputLineHeight = patch.lineHeight;
							}
							if ( 'letterSpacing' in patch ) {
								mapped.inputLetterSpacing = patch.letterSpacing;
							}
							if ( 'transform' in patch ) {
								mapped.inputTransform = patch.transform;
							}
							setAttributes( mapped );
						} }
					/>

					<SegmentedSwitch
						label={ __( 'Field Colors', 'elementary-form' ) }
						value={ inputColorTab }
						options={ [
							{
								label: __( 'Normal', 'elementary-form' ),
								value: 'normal',
							},
							{
								label: __( 'Focus', 'elementary-form' ),
								value: 'focus',
							},
						] }
						onChange={ setInputColorTab }
					/>

					<div className="ef-color-card">
						{ inputColorTab === 'normal' ? (
							<>
								<ColorRow
									label={ __(
										'Input Text',
										'elementary-form'
									) }
									value={ inputTextColor }
									fallbackHint="#111827"
									colors={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( { inputTextColor: val } )
									}
								/>
								<ColorRow
									label={ __(
										'Placeholder Text',
										'elementary-form'
									) }
									value={ inputPlaceholderColor }
									fallbackHint="#9ca3af"
									colors={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											inputPlaceholderColor: val,
										} )
									}
								/>
								<ColorRow
									label={ __(
										'Input Background',
										'elementary-form'
									) }
									value={ inputBgColor }
									fallbackHint="#ffffff"
									colors={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( { inputBgColor: val } )
									}
								/>
								<ColorRow
									label={ __(
										'Input Border',
										'elementary-form'
									) }
									value={ inputBorderColor }
									fallbackHint="#d1d5db"
									colors={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											inputBorderColor: val,
										} )
									}
								/>
								<ColorRow
									label={ __(
										'Checkbox / Radio Accent',
										'elementary-form'
									) }
									value={ accentColor }
									fallbackHint="#111827"
									colors={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( { accentColor: val } )
									}
								/>
								<ColorRow
									label={ __(
										'Checkbox / Radio Label',
										'elementary-form'
									) }
									value={ optionTextColor }
									fallbackHint="#374151"
									colors={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											optionTextColor: val,
										} )
									}
								/>
							</>
						) : (
							<>
								<ColorRow
									label={ __(
										'Focus Text',
										'elementary-form'
									) }
									value={ inputFocusTextColor }
									fallbackHint="#111827"
									colors={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											inputFocusTextColor: val,
										} )
									}
								/>
								<ColorRow
									label={ __(
										'Focus Background',
										'elementary-form'
									) }
									value={ inputFocusBgColor }
									fallbackHint="#ffffff"
									colors={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											inputFocusBgColor: val,
										} )
									}
								/>
								<ColorRow
									label={ __(
										'Focus Border',
										'elementary-form'
									) }
									value={ inputFocusBorderColor }
									fallbackHint="#111827"
									colors={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											inputFocusBorderColor: val,
										} )
									}
								/>
								<ColorRow
									label={ __(
										'Focus Ring Glow',
										'elementary-form'
									) }
									value={ inputFocusRingColor }
									fallbackHint="rgba(17, 24, 39, 0.12)"
									colors={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											inputFocusRingColor: val,
										} )
									}
								/>
							</>
						) }
					</div>

					<OptionalRangeControl
						label={ __( 'Border Width (px)', 'elementary-form' ) }
						value={ inputBorderWidth }
						defaultDisplay={ 1 }
						min={ 0 }
						max={ 8 }
						onChange={ ( val ) =>
							setAttributes( { inputBorderWidth: val } )
						}
					/>

					<OptionalRangeControl
						label={ __( 'Border Radius (px)', 'elementary-form' ) }
						value={ inputBorderRadius }
						defaultDisplay={ 8 }
						min={ 0 }
						max={ 50 }
						onChange={ ( val ) =>
							setAttributes( { inputBorderRadius: val } )
						}
					/>

					<OptionalRangeControl
						label={ __(
							'Vertical Padding (px)',
							'elementary-form'
						) }
						value={ inputPaddingY }
						defaultDisplay={ 11 }
						min={ 0 }
						max={ 40 }
						onChange={ ( val ) =>
							setAttributes( { inputPaddingY: val } )
						}
					/>

					<OptionalRangeControl
						label={ __(
							'Horizontal Padding (px)',
							'elementary-form'
						) }
						value={ inputPaddingX }
						defaultDisplay={ 14 }
						min={ 0 }
						max={ 48 }
						onChange={ ( val ) =>
							setAttributes( { inputPaddingX: val } )
						}
					/>

					<OptionalRangeControl
						label={ __(
							'Focus Ring Width (px)',
							'elementary-form'
						) }
						value={ inputFocusRingWidth }
						defaultDisplay={ 3 }
						min={ 0 }
						max={ 10 }
						onChange={ ( val ) =>
							setAttributes( { inputFocusRingWidth: val } )
						}
					/>

					<OptionalRangeControl
						label={ __(
							'Textarea Min Height (px)',
							'elementary-form'
						) }
						value={ textareaMinHeight }
						defaultDisplay={ 130 }
						min={ 60 }
						max={ 500 }
						step={ 5 }
						onChange={ ( val ) =>
							setAttributes( { textareaMinHeight: val } )
						}
					/>

					<div className="ef-section-reset">
						<Button
							variant="tertiary"
							size="small"
							isDestructive={ true }
							onClick={ resetInputSection }
						>
							{ __( 'Reset Input Styles', 'elementary-form' ) }
						</Button>
					</div>
				</PanelBody>

				<PanelBody
					title={ __( 'Submit Button', 'elementary-form' ) }
					initialOpen={ false }
				>
					<TypographyControls
						fontOptions={ fontOptions }
						sizePlaceholder="15px"
						lineHeightPlaceholder="1.25"
						values={ {
							fontFamily: buttonFontFamily,
							fontSize: buttonFontSize,
							fontWeight: buttonFontWeight,
							fontStyle: buttonFontStyle,
							lineHeight: buttonLineHeight,
							letterSpacing: buttonLetterSpacing,
							transform: buttonTransform,
						} }
						onChange={ ( patch ) => {
							const mapped = {};
							if ( 'fontFamily' in patch ) {
								mapped.buttonFontFamily = patch.fontFamily;
							}
							if ( 'fontSize' in patch ) {
								mapped.buttonFontSize = patch.fontSize;
							}
							if ( 'fontWeight' in patch ) {
								mapped.buttonFontWeight = patch.fontWeight;
							}
							if ( 'fontStyle' in patch ) {
								mapped.buttonFontStyle = patch.fontStyle;
							}
							if ( 'lineHeight' in patch ) {
								mapped.buttonLineHeight = patch.lineHeight;
							}
							if ( 'letterSpacing' in patch ) {
								mapped.buttonLetterSpacing =
									patch.letterSpacing;
							}
							if ( 'transform' in patch ) {
								mapped.buttonTransform = patch.transform;
							}
							setAttributes( mapped );
						} }
					/>

					<SegmentedSwitch
						label={ __( 'Button Colors', 'elementary-form' ) }
						value={ buttonColorTab }
						options={ [
							{
								label: __( 'Normal', 'elementary-form' ),
								value: 'normal',
							},
							{
								label: __( 'Hover', 'elementary-form' ),
								value: 'hover',
							},
						] }
						onChange={ setButtonColorTab }
					/>

					<div className="ef-color-card">
						{ buttonColorTab === 'normal' ? (
							<>
								<ColorRow
									label={ __(
										'Button Text',
										'elementary-form'
									) }
									value={ buttonTextColor }
									fallbackHint="#ffffff"
									colors={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											buttonTextColor: val,
										} )
									}
								/>
								<ColorRow
									label={ __(
										'Button Background',
										'elementary-form'
									) }
									value={ buttonBgColor }
									fallbackHint="#111827"
									colors={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( { buttonBgColor: val } )
									}
								/>
								<ColorRow
									label={ __(
										'Button Border',
										'elementary-form'
									) }
									value={ buttonBorderColor }
									fallbackHint="#111827"
									colors={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											buttonBorderColor: val,
										} )
									}
								/>
							</>
						) : (
							<>
								<ColorRow
									label={ __(
										'Hover Text',
										'elementary-form'
									) }
									value={ buttonHoverTextColor }
									fallbackHint="#ffffff"
									colors={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											buttonHoverTextColor: val,
										} )
									}
								/>
								<ColorRow
									label={ __(
										'Hover Background',
										'elementary-form'
									) }
									value={ buttonHoverBgColor }
									fallbackHint="#1f2937"
									colors={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											buttonHoverBgColor: val,
										} )
									}
								/>
								<ColorRow
									label={ __(
										'Hover Border',
										'elementary-form'
									) }
									value={ buttonHoverBorderColor }
									fallbackHint="#1f2937"
									colors={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											buttonHoverBorderColor: val,
										} )
									}
								/>
							</>
						) }
					</div>

					<SegmentedSwitch
						label={ __( 'Button Width', 'elementary-form' ) }
						value={ buttonWidthMode }
						options={ [
							{
								label: __( 'Auto', 'elementary-form' ),
								value: 'auto',
							},
							{
								label: __( 'Full (100%)', 'elementary-form' ),
								value: 'full',
							},
							{
								label: __( 'Min Width', 'elementary-form' ),
								value: 'custom',
							},
						] }
						onChange={ ( val ) =>
							setAttributes( { buttonWidthMode: val } )
						}
					/>

					{ buttonWidthMode === 'custom' && (
						<OptionalRangeControl
							label={ __(
								'Minimum Button Width (px)',
								'elementary-form'
							) }
							value={ buttonMinWidth }
							defaultDisplay={ 180 }
							min={ 80 }
							max={ 600 }
							step={ 5 }
							onChange={ ( val ) =>
								setAttributes( { buttonMinWidth: val } )
							}
						/>
					) }

					{ buttonWidthMode !== 'full' && (
						<SegmentedSwitch
							label={ __(
								'Button Alignment',
								'elementary-form'
							) }
							value={ buttonAlign }
							options={ [
								{
									label: __( 'Left', 'elementary-form' ),
									value: 'left',
								},
								{
									label: __( 'Center', 'elementary-form' ),
									value: 'center',
								},
								{
									label: __( 'Right', 'elementary-form' ),
									value: 'right',
								},
							] }
							onChange={ ( val ) =>
								setAttributes( { buttonAlign: val } )
							}
						/>
					) }

					<OptionalRangeControl
						label={ __( 'Border Width (px)', 'elementary-form' ) }
						value={ buttonBorderWidth }
						defaultDisplay={ 1 }
						min={ 0 }
						max={ 8 }
						onChange={ ( val ) =>
							setAttributes( { buttonBorderWidth: val } )
						}
					/>

					<OptionalRangeControl
						label={ __( 'Border Radius (px)', 'elementary-form' ) }
						value={ buttonBorderRadius }
						defaultDisplay={ 8 }
						min={ 0 }
						max={ 60 }
						onChange={ ( val ) =>
							setAttributes( { buttonBorderRadius: val } )
						}
					/>

					<OptionalRangeControl
						label={ __(
							'Vertical Padding (px)',
							'elementary-form'
						) }
						value={ buttonPaddingY }
						defaultDisplay={ 12 }
						min={ 0 }
						max={ 40 }
						onChange={ ( val ) =>
							setAttributes( { buttonPaddingY: val } )
						}
					/>

					<OptionalRangeControl
						label={ __(
							'Horizontal Padding (px)',
							'elementary-form'
						) }
						value={ buttonPaddingX }
						defaultDisplay={ 26 }
						min={ 0 }
						max={ 80 }
						onChange={ ( val ) =>
							setAttributes( { buttonPaddingX: val } )
						}
					/>

					<div className="ef-section-reset">
						<Button
							variant="tertiary"
							size="small"
							isDestructive={ true }
							onClick={ resetButtonSection }
						>
							{ __( 'Reset Button Styles', 'elementary-form' ) }
						</Button>
					</div>
				</PanelBody>

				<PanelBody
					title={ __( 'Validation & Notices', 'elementary-form' ) }
					initialOpen={ false }
				>
					<SegmentedSwitch
						label={ __(
							'Canvas Preview State',
							'elementary-form'
						) }
						value={ previewState }
						options={ previewStateOptions }
						onChange={ setPreviewState }
					/>

					<SelectControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ __(
							'Validation & Notice Font Family',
							'elementary-form'
						) }
						value={ noticeFontFamily }
						options={ fontOptions }
						onChange={ ( val ) =>
							setAttributes( { noticeFontFamily: val } )
						}
					/>

					<div className="ef-grid-2">
						{ UnitControl ? (
							<UnitControl
								__next40pxDefaultSize
								label={ __(
									'Field Tip Size',
									'elementary-form'
								) }
								value={ fieldErrorFontSize }
								units={ FONT_UNITS }
								placeholder="13px"
								onChange={ ( val ) =>
									setAttributes( {
										fieldErrorFontSize: val || '',
									} )
								}
							/>
						) : (
							<TextControl
								__next40pxDefaultSize
								__nextHasNoMarginBottom
								label={ __(
									'Field Tip Size',
									'elementary-form'
								) }
								value={ fieldErrorFontSize }
								placeholder="13px"
								onChange={ ( val ) =>
									setAttributes( { fieldErrorFontSize: val } )
								}
							/>
						) }

						{ UnitControl ? (
							<UnitControl
								__next40pxDefaultSize
								label={ __(
									'Notice Box Size',
									'elementary-form'
								) }
								value={ noticeFontSize }
								units={ FONT_UNITS }
								placeholder="14.5px"
								onChange={ ( val ) =>
									setAttributes( {
										noticeFontSize: val || '',
									} )
								}
							/>
						) : (
							<TextControl
								__next40pxDefaultSize
								__nextHasNoMarginBottom
								label={ __(
									'Notice Box Size',
									'elementary-form'
								) }
								value={ noticeFontSize }
								placeholder="14.5px"
								onChange={ ( val ) =>
									setAttributes( { noticeFontSize: val } )
								}
							/>
						) }
					</div>

					<SegmentedSwitch
						label={ __( 'Notice Color Target', 'elementary-form' ) }
						value={ noticeColorTab }
						options={ [
							{
								label: __( 'Field Tip', 'elementary-form' ),
								value: 'tips',
							},
							{
								label: __( 'Success', 'elementary-form' ),
								value: 'success',
							},
							{
								label: __( 'Error Box', 'elementary-form' ),
								value: 'error',
							},
						] }
						onChange={ ( tab ) => {
							setNoticeColorTab( tab );
							if ( tab === 'success' ) {
								setPreviewState( 'success' );
							} else if ( tab === 'error' || tab === 'tips' ) {
								setPreviewState( 'error' );
							}
						} }
					/>

					<div className="ef-color-card">
						{ noticeColorTab === 'tips' && (
							<>
								<ColorRow
									label={ __(
										'Field Error Text',
										'elementary-form'
									) }
									value={ fieldErrorColor }
									fallbackHint="#dc2626"
									colors={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											fieldErrorColor: val,
										} )
									}
								/>
								<ColorRow
									label={ __(
										'Invalid Input Border',
										'elementary-form'
									) }
									value={ fieldErrorBorderColor }
									fallbackHint="#dc2626"
									colors={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											fieldErrorBorderColor: val,
										} )
									}
								/>
							</>
						) }

						{ noticeColorTab === 'success' && (
							<>
								<ColorRow
									label={ __(
										'Success Text',
										'elementary-form'
									) }
									value={ successTextColor }
									fallbackHint="#14532d"
									colors={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											successTextColor: val,
										} )
									}
								/>
								<ColorRow
									label={ __(
										'Success Background',
										'elementary-form'
									) }
									value={ successBgColor }
									fallbackHint="#f0fdf4"
									colors={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( { successBgColor: val } )
									}
								/>
								<ColorRow
									label={ __(
										'Success Border',
										'elementary-form'
									) }
									value={ successBorderColor }
									fallbackHint="#16a34a"
									colors={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											successBorderColor: val,
										} )
									}
								/>
							</>
						) }

						{ noticeColorTab === 'error' && (
							<>
								<ColorRow
									label={ __(
										'Error Box Text',
										'elementary-form'
									) }
									value={ errorTextColor }
									fallbackHint="#7f1d1d"
									colors={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( { errorTextColor: val } )
									}
								/>
								<ColorRow
									label={ __(
										'Error Box Background',
										'elementary-form'
									) }
									value={ errorBgColor }
									fallbackHint="#fef2f2"
									colors={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( { errorBgColor: val } )
									}
								/>
								<ColorRow
									label={ __(
										'Error Box Border',
										'elementary-form'
									) }
									value={ errorBorderColor }
									fallbackHint="#dc2626"
									colors={ colorPalettes }
									onChange={ ( val ) =>
										setAttributes( {
											errorBorderColor: val,
										} )
									}
								/>
							</>
						) }
					</div>

					<OptionalRangeControl
						label={ __(
							'Notice Box Radius (px)',
							'elementary-form'
						) }
						value={ noticeRadius }
						defaultDisplay={ 8 }
						min={ 0 }
						max={ 40 }
						onChange={ ( val ) =>
							setAttributes( { noticeRadius: val } )
						}
					/>

					<OptionalRangeControl
						label={ __(
							'Notice Vertical Padding (px)',
							'elementary-form'
						) }
						value={ noticePaddingY }
						defaultDisplay={ 13 }
						min={ 0 }
						max={ 40 }
						onChange={ ( val ) =>
							setAttributes( { noticePaddingY: val } )
						}
					/>

					<OptionalRangeControl
						label={ __(
							'Notice Horizontal Padding (px)',
							'elementary-form'
						) }
						value={ noticePaddingX }
						defaultDisplay={ 16 }
						min={ 0 }
						max={ 48 }
						onChange={ ( val ) =>
							setAttributes( { noticePaddingX: val } )
						}
					/>

					<div className="ef-section-reset">
						<Button
							variant="tertiary"
							size="small"
							isDestructive={ true }
							onClick={ resetNoticeSection }
						>
							{ __( 'Reset Notice Styles', 'elementary-form' ) }
						</Button>
					</div>
				</PanelBody>
			</InspectorControls>

			<div { ...blockProps }>
				{ formsData.loading ? (
					<div className="ef-setup-card">
						<Spinner />
						<span>
							{ __( 'Loading forms…', 'elementary-form' ) }
						</span>
					</div>
				) : ! formsData.cf7Active ? (
					<div className="ef-setup-card">
						<strong className="ef-setup-card__title">
							{ __( 'Elementary Form', 'elementary-form' ) }
						</strong>
						<Notice status="warning" isDismissible={ false }>
							{ __(
								'Contact Form 7 is not active. Please install and activate Contact Form 7 to select and style your forms.',
								'elementary-form'
							) }
						</Notice>
					</div>
				) : formsData.forms.length === 0 ? (
					<div className="ef-setup-card">
						<strong className="ef-setup-card__title">
							{ __( 'Elementary Form', 'elementary-form' ) }
						</strong>
						<p className="ef-setup-card__desc">
							{ __(
								'No published Contact Form 7 forms were found on this site.',
								'elementary-form'
							) }
						</p>
						<div className="ef-setup-card__actions">
							<Button
								variant="primary"
								href="admin.php?page=wpcf7-new"
								target="_blank"
								rel="noopener noreferrer"
							>
								{ __(
									'Create Form in Contact Form 7 ↗',
									'elementary-form'
								) }
							</Button>
							<Button
								variant="secondary"
								onClick={ fetchFormsList }
							>
								{ __( 'Refresh', 'elementary-form' ) }
							</Button>
						</div>
					</div>
				) : ! formId || formId <= 0 ? (
					<div className="ef-setup-card">
						<strong className="ef-setup-card__title">
							{ __( 'Elementary Form', 'elementary-form' ) }
						</strong>
						<p className="ef-setup-card__desc">
							{ __(
								'Choose a Contact Form 7 form to preview and customize its fonts, fields, and submit button.',
								'elementary-form'
							) }
						</p>
						<div className="ef-setup-card__select">
							<SelectControl
								__next40pxDefaultSize
								__nextHasNoMarginBottom
								label={ __( 'Select Form', 'elementary-form' ) }
								hideLabelFromVision={ true }
								value="0"
								options={ formSelectOptions }
								onChange={ ( val ) =>
									setAttributes( {
										formId: parseInt( val, 10 ) || 0,
									} )
								}
							/>
						</div>
					</div>
				) : previewLoading ? (
					<div className="ef-setup-card">
						<Spinner />
						<span>
							{ __(
								'Rendering form preview…',
								'elementary-form'
							) }
						</span>
					</div>
				) : ! simulatedHtml ? (
					<div className="ef-setup-card">
						<Notice status="error" isDismissible={ false }>
							{ __(
								'Selected form could not be found or is unpublished. Please select another form.',
								'elementary-form'
							) }
						</Notice>
					</div>
				) : (
					<div
						className="ef-editor-preview"
						onSubmit={ ( event ) => event.preventDefault() }
						dangerouslySetInnerHTML={ { __html: simulatedHtml } }
					/>
				) }
			</div>
		</>
	);
}