<?php
/**
 * Plugin Name:       Elementary Form – Visual Form Styler for FSE
 * Plugin URI:        https://github.com/elementary-agency/elementary-form
 * Description:       [Discontinued — Moved to Elementary Blocks] Lightweight, FSE-native visual form styler block for Contact Form 7 with full Font Library typography, responsive container widths, shadows, and complete submit button control.
 * Version:           1.1.2
 * Requires at least: 6.5
 * Requires PHP:      7.4
 * Requires Plugins:  contact-form-7
 * Author:            Elementary Agency
 * Author URI:        https://elementary.com.tr
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       elementary-form
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

if ( ! defined( 'ELEMENTARY_FORM_VERSION' ) ) {
	define( 'ELEMENTARY_FORM_VERSION', '1.1.2' );
}

if ( ! function_exists( 'elementary_form_is_cf7_active' ) ) {
	/**
	 * Checks whether Contact Form 7 is installed and active.
	 *
	 * @return bool
	 */
	function elementary_form_is_cf7_active(): bool {
		return class_exists( 'WPCF7_ContactForm' ) || shortcode_exists( 'contact-form-7' );
	}
}

if ( ! function_exists( 'elementary_form_clamp_optional_int' ) ) {
	/**
	 * Validates an optional non-negative integer attribute (-1 means unset).
	 *
	 * @param mixed $value Raw attribute value.
	 * @param int   $min   Minimum allowed integer (0 or greater).
	 * @param int   $max   Maximum allowed integer.
	 * @return int|null Clamped integer or null when unset.
	 */
	function elementary_form_clamp_optional_int( $value, int $min, int $max ): ?int {
		if ( null === $value || '' === $value || ! is_numeric( $value ) ) {
			return null;
		}

		$int_value = intval( $value );
		if ( $int_value < 0 ) {
			return null;
		}

		$clean_value = absint( $int_value );
		return max( $min, min( $max, $clean_value ) );
	}
}

if ( ! function_exists( 'elementary_form_sanitize_enum' ) ) {
	/**
	 * Validates a string against a strict whitelist.
	 *
	 * @param mixed    $value   Raw value.
	 * @param string[] $allowed Allowed string values.
	 * @param string   $default Fallback value.
	 * @return string
	 */
	function elementary_form_sanitize_enum( $value, array $allowed, string $default = '' ): string {
		if ( ! is_string( $value ) ) {
			return $default;
		}

		$trimmed = trim( $value );
		return in_array( $trimmed, $allowed, true ) ? $trimmed : $default;
	}
}

if ( ! function_exists( 'elementary_form_sanitize_css_color' ) ) {
	/**
	 * Strictly validates CSS color values for inline custom properties.
	 *
	 * @param mixed  $color    Raw color input.
	 * @param string $fallback Fallback string when invalid or empty.
	 * @return string
	 */
	function elementary_form_sanitize_css_color( $color, string $fallback = '' ): string {
		if ( ! is_string( $color ) ) {
			return $fallback;
		}

		$color = trim( $color );
		if ( '' === $color ) {
			return $fallback;
		}

		if ( preg_match( '/[;{}<>"\'\\\\]/', $color ) ) {
			return $fallback;
		}

		$keyword_map = array(
			'transparent'  => 'transparent',
			'currentcolor' => 'currentColor',
			'inherit'      => 'inherit',
		);
		$lower_color = strtolower( $color );
		if ( in_array( $lower_color, array_keys( $keyword_map ), true ) ) {
			return $keyword_map[ $lower_color ];
		}

		$valid_hex = sanitize_hex_color( $color );
		if ( is_string( $valid_hex ) && '' !== $valid_hex ) {
			return $valid_hex;
		}

		if ( preg_match( '/^#(?:[0-9a-fA-F]{4}|[0-9a-fA-F]{8})$/', $color ) ) {
			return $color;
		}

		if ( preg_match( '/^rgba?\(\s*\d{1,3}%?(?:\s*,\s*|\s+)\d{1,3}%?(?:\s*,\s*|\s+)\d{1,3}%?(?:\s*(?:,|\/)\s*(?:0|1|0?\.\d+|\d{1,3}%))?\s*\)$/i', $color ) ) {
			return $color;
		}

		if ( preg_match( '/^hsla?\(\s*-?\d+(?:\.\d+)?(?:deg|rad|grad|turn)?(?:\s*,\s*|\s+)\d{1,3}(?:\.\d+)?%(?:\s*,\s*|\s+)\d{1,3}(?:\.\d+)?%(?:\s*(?:,|\/)\s*(?:0|1|0?\.\d+|\d{1,3}%))?\s*\)$/i', $color ) ) {
			return $color;
		}

		if ( preg_match( '/^var\(\s*(--[a-zA-Z0-9_-]+)(?:\s*,\s*(.+))?\s*\)$/', $color, $matches ) ) {
			$property_name = $matches[1];
			if ( isset( $matches[2] ) && '' !== trim( $matches[2] ) ) {
				$validated_fallback = elementary_form_sanitize_css_color( trim( $matches[2] ), '' );
				if ( '' === $validated_fallback ) {
					return $fallback;
				}
				return 'var(' . $property_name . ', ' . $validated_fallback . ')';
			}
			return 'var(' . $property_name . ')';
		}

		return $fallback;
	}
}

if ( ! function_exists( 'elementary_form_sanitize_font_family' ) ) {
	/**
	 * Validates FSE font-family presets and safe system font stacks without quotes.
	 *
	 * @param mixed $value Raw font-family value.
	 * @return string
	 */
	function elementary_form_sanitize_font_family( $value ): string {
		if ( ! is_string( $value ) ) {
			return '';
		}

		$trimmed = trim( $value );
		if ( '' === $trimmed ) {
			return '';
		}

		if ( 'inherit' === strtolower( $trimmed ) ) {
			return 'inherit';
		}

		if ( preg_match( '/^var\(\s*(--wp--preset--font-family--[a-zA-Z0-9_-]+)\s*\)$/', $trimmed, $matches ) ) {
			return 'var(' . $matches[1] . ')';
		}

		$unquoted = str_replace( array( '"', "'" ), '', $trimmed );
		$unquoted = preg_replace( '/\s+/', ' ', trim( $unquoted ) );

		if ( is_string( $unquoted ) && '' !== $unquoted && preg_match( '/^[a-zA-Z0-9\s,\-_]+$/', $unquoted ) ) {
			return $unquoted;
		}

		return '';
	}
}

if ( ! function_exists( 'elementary_form_sanitize_font_size' ) ) {
	/**
	 * Validates FSE font-size presets or numeric CSS font sizes (px, rem, em, %).
	 *
	 * @param mixed $value Raw font-size value.
	 * @return string
	 */
	function elementary_form_sanitize_font_size( $value ): string {
		if ( is_int( $value ) || is_float( $value ) ) {
			return $value > 0 ? number_format( floatval( $value ), 2, '.', '' ) . 'px' : '';
		}

		if ( ! is_string( $value ) ) {
			return '';
		}

		$trimmed = trim( $value );
		if ( '' === $trimmed ) {
			return '';
		}

		if ( preg_match( '/^var\(\s*(--wp--preset--font-size--[a-zA-Z0-9_-]+)\s*\)$/', $trimmed, $matches ) ) {
			return 'var(' . $matches[1] . ')';
		}

		if ( preg_match( '/^\d+(?:\.\d+)?$/', $trimmed ) ) {
			return floatval( $trimmed ) > 0 ? $trimmed . 'px' : '';
		}

		if ( preg_match( '/^(\d+(?:\.\d+)?)(px|rem|em|%)$/', $trimmed, $matches ) ) {
			return floatval( $matches[1] ) > 0 ? $matches[1] . $matches[2] : '';
		}

		return '';
	}
}

if ( ! function_exists( 'elementary_form_sanitize_line_height' ) ) {
	/**
	 * Validates CSS line-height values.
	 *
	 * @param mixed $value Raw line-height value.
	 * @return string
	 */
	function elementary_form_sanitize_line_height( $value ): string {
		if ( ! is_string( $value ) && ! is_numeric( $value ) ) {
			return '';
		}

		$trimmed = trim( (string) $value );
		if ( '' === $trimmed ) {
			return '';
		}

		if ( 'normal' === strtolower( $trimmed ) ) {
			return 'normal';
		}

		if ( preg_match( '/^(\d+(?:\.\d+)?)(px|rem|em|%)?$/', $trimmed, $matches ) ) {
			return floatval( $matches[1] ) > 0 ? $trimmed : '';
		}

		return '';
	}
}

if ( ! function_exists( 'elementary_form_sanitize_letter_spacing' ) ) {
	/**
	 * Validates CSS letter-spacing values (normal, 0, px, rem, em).
	 *
	 * @param mixed $value Raw letter-spacing value.
	 * @return string
	 */
	function elementary_form_sanitize_letter_spacing( $value ): string {
		if ( ! is_string( $value ) && ! is_numeric( $value ) ) {
			return '';
		}

		$trimmed = trim( (string) $value );
		if ( '' === $trimmed ) {
			return '';
		}

		if ( 'normal' === strtolower( $trimmed ) ) {
			return 'normal';
		}

		if ( '0' === $trimmed || '0px' === $trimmed ) {
			return '0px';
		}

		if ( preg_match( '/^-?\d+(?:\.\d+)?(?:px|rem|em)$/', $trimmed ) ) {
			return $trimmed;
		}

		return '';
	}
}

if ( ! function_exists( 'elementary_form_resolve_shadow_preset' ) ) {
	/**
	 * Maps a strict shadow preset key to a safe CSS box-shadow value.
	 *
	 * @param mixed  $preset Preset slug.
	 * @param string $target Target context ('box', 'input', 'button').
	 * @return string Safe CSS box-shadow declaration or empty string.
	 */
	function elementary_form_resolve_shadow_preset( $preset, string $target ): string {
		if ( ! is_string( $preset ) ) {
			return '';
		}

		$key = trim( $preset );
		if ( '' === $key || 'none' === $key ) {
			return '';
		}

		if ( 'box' === $target ) {
			$map = array(
				'sm'   => '0 2px 10px -1px var(--ef-box-shadow-color, rgba(15, 23, 42, 0.07))',
				'md'   => '0 10px 28px -4px var(--ef-box-shadow-color, rgba(15, 23, 42, 0.11))',
				'lg'   => '0 20px 42px -8px var(--ef-box-shadow-color, rgba(15, 23, 42, 0.16))',
				'xl'   => '0 28px 60px -12px var(--ef-box-shadow-color, rgba(15, 23, 42, 0.22))',
				'glow' => '0 0 28px 0 var(--ef-box-shadow-color, rgba(99, 102, 241, 0.24))',
			);
			return $map[ $key ] ?? '';
		}

		if ( 'input' === $target ) {
			$map = array(
				'inset' => 'inset 0 1px 3px rgba(15, 23, 42, 0.08)',
				'sm'    => '0 1px 4px rgba(15, 23, 42, 0.06)',
				'md'    => '0 4px 12px rgba(15, 23, 42, 0.09)',
			);
			return $map[ $key ] ?? '';
		}

		if ( 'button' === $target ) {
			$map = array(
				'sm'   => '0 2px 8px -1px var(--ef-btn-shadow-color, rgba(15, 23, 42, 0.16))',
				'md'   => '0 8px 20px -3px var(--ef-btn-shadow-color, rgba(15, 23, 42, 0.22))',
				'lg'   => '0 14px 30px -4px var(--ef-btn-shadow-color, rgba(15, 23, 42, 0.28))',
				'glow' => '0 6px 24px -2px var(--ef-btn-shadow-color, rgba(99, 102, 241, 0.42))',
			);
			return $map[ $key ] ?? '';
		}

		return '';
	}
}

if ( ! function_exists( 'elementary_form_get_site_font_family' ) ) {
	/**
	 * Retrieves the active FSE site body font-family from Global Styles if defined.
	 *
	 * @return string
	 */
	function elementary_form_get_site_font_family(): string {
		if ( ! function_exists( 'wp_get_global_styles' ) ) {
			return '';
		}

		$global_font = wp_get_global_styles( array( 'typography', 'fontFamily' ) );
		if ( ! is_string( $global_font ) || '' === trim( $global_font ) ) {
			return '';
		}

		return elementary_form_sanitize_font_family( $global_font );
	}
}

if ( ! function_exists( 'elementary_form_build_wrapper_context' ) ) {
	/**
	 * Builds validated wrapper CSS classes and inline custom properties from block attributes.
	 *
	 * @param array<string, mixed> $attributes Block attributes.
	 * @return array{class: string, style: string}
	 */
	function elementary_form_build_wrapper_context( array $attributes ): array {
		$classes      = array( 'ef-wrapper' );
		$declarations = array();

		$site_font = elementary_form_get_site_font_family();
		if ( '' !== $site_font ) {
			$declarations['--ef-site-ff'] = $site_font;
		}

		// Responsive Percentage Container Width (D / T / M, default 100%).
		$w_desktop = elementary_form_clamp_optional_int( $attributes['widthDesktop'] ?? 100, 20, 100 ) ?? 100;
		$w_tablet  = elementary_form_clamp_optional_int( $attributes['widthTablet'] ?? 100, 20, 100 ) ?? 100;
		$w_mobile  = elementary_form_clamp_optional_int( $attributes['widthMobile'] ?? 100, 20, 100 ) ?? 100;

		if ( $w_desktop < 100 || $w_tablet < 100 || $w_mobile < 100 ) {
			$classes[]                     = 'ef-has-custom-width';
			$declarations['--ef-w-scale-d'] = rtrim( rtrim( number_format( $w_desktop / 100, 2, '.', '' ), '0' ), '.' );
			$declarations['--ef-w-scale-t'] = rtrim( rtrim( number_format( $w_tablet / 100, 2, '.', '' ), '0' ), '.' );
			$declarations['--ef-w-scale-m'] = rtrim( rtrim( number_format( $w_mobile / 100, 2, '.', '' ), '0' ), '.' );
		}

		// Per-device Multi-Column Grid (with backwards compatibility for v1.0 formColumns).
		$legacy_cols = isset( $attributes['formColumns'] )
			? elementary_form_sanitize_enum( $attributes['formColumns'], array( '1', '2' ), '' )
			: '';

		$cols_d = isset( $attributes['columnsDesktop'] )
			? elementary_form_sanitize_enum( $attributes['columnsDesktop'], array( '1', '2' ), '1' )
			: '1';
		$cols_t = isset( $attributes['columnsTablet'] )
			? elementary_form_sanitize_enum( $attributes['columnsTablet'], array( '1', '2' ), '1' )
			: '1';
		$cols_m = isset( $attributes['columnsMobile'] )
			? elementary_form_sanitize_enum( $attributes['columnsMobile'], array( '1', '2' ), '1' )
			: '1';

		if ( '2' === $legacy_cols && '1' === $cols_d && '1' === $cols_t ) {
			$cols_d = '2';
			$cols_t = '2';
		}

		if ( '2' === $cols_d ) {
			$classes[] = 'ef-cols-d-2';
		}
		if ( '2' === $cols_t ) {
			$classes[] = 'ef-cols-t-2';
		}
		if ( '2' === $cols_m ) {
			$classes[] = 'ef-cols-m-2';
		}

		// Container Outer Hover Border & Box Shadows.
		if ( isset( $attributes['boxHoverBorderColor'] ) ) {
			$box_hover_border = elementary_form_sanitize_css_color( $attributes['boxHoverBorderColor'], '' );
			if ( '' !== $box_hover_border ) {
				$classes[]                         = 'ef-has-box-hover-border';
				$declarations['--ef-box-hover-border'] = $box_hover_border;
			}
		}

		if ( isset( $attributes['boxShadowColor'] ) ) {
			$box_shadow_color = elementary_form_sanitize_css_color( $attributes['boxShadowColor'], '' );
			if ( '' !== $box_shadow_color ) {
				$declarations['--ef-box-shadow-color'] = $box_shadow_color;
			}
		}

		$box_shadow_val = elementary_form_resolve_shadow_preset( $attributes['boxShadow'] ?? 'none', 'box' );
		if ( '' !== $box_shadow_val ) {
			$classes[]                       = 'ef-has-box-shadow';
			$declarations['--ef-box-shadow'] = $box_shadow_val;
		}

		$box_hover_shadow_val = elementary_form_resolve_shadow_preset( $attributes['boxHoverShadow'] ?? 'none', 'box' );
		if ( '' !== $box_hover_shadow_val ) {
			$classes[]                             = 'ef-has-box-hover-shadow';
			$declarations['--ef-box-hover-shadow'] = $box_hover_shadow_val;
		}

		// Input Shadow.
		$input_shadow_val = elementary_form_resolve_shadow_preset( $attributes['inputShadow'] ?? 'none', 'input' );
		if ( '' !== $input_shadow_val ) {
			$declarations['--ef-input-shadow'] = $input_shadow_val;
		}

		// Submit Button Width, Alignment, Shadows & Hover Lift.
		$btn_width_mode = isset( $attributes['buttonWidthMode'] )
			? elementary_form_sanitize_enum( $attributes['buttonWidthMode'], array( 'auto', 'full', 'custom' ), 'auto' )
			: 'auto';

		if ( 'full' === $btn_width_mode ) {
			$classes[] = 'ef-btn-width-full';
		} elseif ( 'custom' === $btn_width_mode ) {
			$classes[] = 'ef-btn-width-custom';
			$min_width = elementary_form_clamp_optional_int( $attributes['buttonMinWidth'] ?? -1, 80, 600 );
			if ( null !== $min_width ) {
				$declarations['--ef-btn-min-w'] = $min_width . 'px';
			}
		}

		$btn_align = isset( $attributes['buttonAlign'] )
			? elementary_form_sanitize_enum( $attributes['buttonAlign'], array( 'left', 'center', 'right' ), 'left' )
			: 'left';
		$classes[] = 'ef-btn-align-' . $btn_align;

		if ( isset( $attributes['buttonShadowColor'] ) ) {
			$btn_shadow_color = elementary_form_sanitize_css_color( $attributes['buttonShadowColor'], '' );
			if ( '' !== $btn_shadow_color ) {
				$declarations['--ef-btn-shadow-color'] = $btn_shadow_color;
			}
		}

		$btn_shadow_val = elementary_form_resolve_shadow_preset( $attributes['buttonShadow'] ?? 'none', 'button' );
		if ( '' !== $btn_shadow_val ) {
			$declarations['--ef-btn-shadow'] = $btn_shadow_val;
		}

		$btn_hover_shadow_val = elementary_form_resolve_shadow_preset( $attributes['buttonHoverShadow'] ?? 'none', 'button' );
		if ( '' !== $btn_hover_shadow_val ) {
			$declarations['--ef-btn-hover-shadow'] = $btn_hover_shadow_val;
		}

		if ( ! empty( $attributes['buttonHoverLift'] ) ) {
			$classes[] = 'ef-btn-hover-lift';
		}

		// Captcha & Submit Button Dedicated Top Spacing.
		$captcha_mt = elementary_form_clamp_optional_int( $attributes['captchaTopSpacing'] ?? -1, 0, 64 );
		if ( null !== $captcha_mt ) {
			$classes[]                       = 'ef-has-captcha-mt';
			$declarations['--ef-captcha-mt'] = $captcha_mt . 'px';
		}

		$btn_mt = elementary_form_clamp_optional_int( $attributes['buttonTopSpacing'] ?? -1, 0, 64 );
		if ( null !== $btn_mt ) {
			$classes[]                   = 'ef-has-btn-mt';
			$declarations['--ef-btn-mt'] = $btn_mt . 'px';
		}

		// Typography: Font Families.
		$font_family_map = array(
			'labelFontFamily'  => '--ef-label-ff',
			'inputFontFamily'  => '--ef-input-ff',
			'buttonFontFamily' => '--ef-btn-ff',
			'noticeFontFamily' => '--ef-notice-ff',
		);
		foreach ( $font_family_map as $attr_key => $css_var ) {
			if ( isset( $attributes[ $attr_key ] ) ) {
				$clean_ff = elementary_form_sanitize_font_family( $attributes[ $attr_key ] );
				if ( '' !== $clean_ff ) {
					$declarations[ $css_var ] = $clean_ff;
				}
			}
		}

		// Typography: Font Sizes.
		$font_size_map = array(
			'labelFontSize'      => '--ef-label-fs',
			'inputFontSize'      => '--ef-input-fs',
			'buttonFontSize'     => '--ef-btn-fs',
			'fieldErrorFontSize' => '--ef-tip-fs',
			'noticeFontSize'     => '--ef-notice-fs',
		);
		foreach ( $font_size_map as $attr_key => $css_var ) {
			if ( isset( $attributes[ $attr_key ] ) ) {
				$clean_fs = elementary_form_sanitize_font_size( $attributes[ $attr_key ] );
				if ( '' !== $clean_fs ) {
					$declarations[ $css_var ] = $clean_fs;
				}
			}
		}

		// Typography: Weights, Styles, Line Heights, Letter Spacings, Transforms.
		$allowed_weights = array( '100', '200', '300', '400', '500', '600', '700', '800', '900' );
		$font_weight_map = array(
			'labelFontWeight'  => '--ef-label-fw',
			'inputFontWeight'  => '--ef-input-fw',
			'buttonFontWeight' => '--ef-btn-fw',
		);
		foreach ( $font_weight_map as $attr_key => $css_var ) {
			if ( isset( $attributes[ $attr_key ] ) ) {
				$clean_fw = elementary_form_sanitize_enum( $attributes[ $attr_key ], $allowed_weights, '' );
				if ( '' !== $clean_fw ) {
					$declarations[ $css_var ] = $clean_fw;
				}
			}
		}

		$allowed_styles = array( 'normal', 'italic' );
		$font_style_map = array(
			'labelFontStyle'  => '--ef-label-fst',
			'inputFontStyle'  => '--ef-input-fst',
			'buttonFontStyle' => '--ef-btn-fst',
		);
		foreach ( $font_style_map as $attr_key => $css_var ) {
			if ( isset( $attributes[ $attr_key ] ) ) {
				$clean_fst = elementary_form_sanitize_enum( $attributes[ $attr_key ], $allowed_styles, '' );
				if ( '' !== $clean_fst ) {
					$declarations[ $css_var ] = $clean_fst;
				}
			}
		}

		$line_height_map = array(
			'labelLineHeight'  => '--ef-label-lh',
			'inputLineHeight'  => '--ef-input-lh',
			'buttonLineHeight' => '--ef-btn-lh',
		);
		foreach ( $line_height_map as $attr_key => $css_var ) {
			if ( isset( $attributes[ $attr_key ] ) ) {
				$clean_lh = elementary_form_sanitize_line_height( $attributes[ $attr_key ] );
				if ( '' !== $clean_lh ) {
					$declarations[ $css_var ] = $clean_lh;
				}
			}
		}

		$letter_spacing_map = array(
			'labelLetterSpacing'  => '--ef-label-ls',
			'inputLetterSpacing'  => '--ef-input-ls',
			'buttonLetterSpacing' => '--ef-btn-ls',
		);
		foreach ( $letter_spacing_map as $attr_key => $css_var ) {
			if ( isset( $attributes[ $attr_key ] ) ) {
				$clean_ls = elementary_form_sanitize_letter_spacing( $attributes[ $attr_key ] );
				if ( '' !== $clean_ls ) {
					$declarations[ $css_var ] = $clean_ls;
				}
			}
		}

		$allowed_transforms = array( 'none', 'uppercase', 'lowercase', 'capitalize' );
		$transform_map      = array(
			'labelTransform'  => '--ef-label-tt',
			'inputTransform'  => '--ef-input-tt',
			'buttonTransform' => '--ef-btn-tt',
		);
		foreach ( $transform_map as $attr_key => $css_var ) {
			if ( isset( $attributes[ $attr_key ] ) ) {
				$clean_tt = elementary_form_sanitize_enum( $attributes[ $attr_key ], $allowed_transforms, '' );
				if ( '' !== $clean_tt ) {
					$declarations[ $css_var ] = $clean_tt;
				}
			}
		}

		// Colors (including new Input Hover Bg & Input Hover Border).
		$color_map = array(
			'labelColor'             => '--ef-label-color',
			'inputTextColor'         => '--ef-input-color',
			'inputPlaceholderColor'  => '--ef-placeholder-color',
			'inputBgColor'           => '--ef-input-bg',
			'inputBorderColor'       => '--ef-input-border-color',
			'inputHoverBgColor'      => '--ef-input-hover-bg',
			'inputHoverBorderColor'  => '--ef-input-hover-border',
			'inputFocusTextColor'    => '--ef-focus-color',
			'inputFocusBgColor'      => '--ef-focus-bg',
			'inputFocusBorderColor'  => '--ef-focus-border-color',
			'inputFocusRingColor'    => '--ef-focus-ring-color',
			'accentColor'            => '--ef-accent-color',
			'optionTextColor'        => '--ef-option-color',
			'buttonTextColor'        => '--ef-btn-color',
			'buttonBgColor'          => '--ef-btn-bg',
			'buttonBorderColor'      => '--ef-btn-border-color',
			'buttonHoverTextColor'   => '--ef-btn-hover-color',
			'buttonHoverBgColor'     => '--ef-btn-hover-bg',
			'buttonHoverBorderColor' => '--ef-btn-hover-border-color',
			'fieldErrorColor'        => '--ef-tip-color',
			'fieldErrorBorderColor'  => '--ef-invalid-border',
			'successTextColor'       => '--ef-success-color',
			'successBgColor'         => '--ef-success-bg',
			'successBorderColor'     => '--ef-success-border',
			'errorTextColor'         => '--ef-error-color',
			'errorBgColor'           => '--ef-error-bg',
			'errorBorderColor'       => '--ef-error-border',
		);
		foreach ( $color_map as $attr_key => $css_var ) {
			if ( isset( $attributes[ $attr_key ] ) ) {
				$clean_color = elementary_form_sanitize_css_color( $attributes[ $attr_key ], '' );
				if ( '' !== $clean_color ) {
					$declarations[ $css_var ] = $clean_color;
				}
			}
		}

		// Pixel Dimensions.
		$px_map = array(
			'fieldGap'            => array( '--ef-field-gap', 0, 80 ),
			'columnGap'           => array( '--ef-col-gap', 0, 80 ),
			'labelSpacing'        => array( '--ef-label-gap', 0, 32 ),
			'inputBorderWidth'    => array( '--ef-input-bw', 0, 8 ),
			'inputBorderRadius'   => array( '--ef-input-radius', 0, 50 ),
			'inputPaddingY'       => array( '--ef-input-py', 0, 40 ),
			'inputPaddingX'       => array( '--ef-input-px', 0, 48 ),
			'inputFocusRingWidth' => array( '--ef-focus-ring-w', 0, 10 ),
			'textareaMinHeight'   => array( '--ef-textarea-min-h', 60, 500 ),
			'buttonBorderWidth'   => array( '--ef-btn-bw', 0, 8 ),
			'buttonBorderRadius'  => array( '--ef-btn-radius', 0, 60 ),
			'buttonPaddingY'      => array( '--ef-btn-py', 0, 40 ),
			'buttonPaddingX'      => array( '--ef-btn-px', 0, 80 ),
			'noticeRadius'        => array( '--ef-notice-radius', 0, 40 ),
			'noticePaddingY'      => array( '--ef-notice-py', 0, 40 ),
			'noticePaddingX'      => array( '--ef-notice-px', 0, 48 ),
		);
		foreach ( $px_map as $attr_key => $config ) {
			if ( isset( $attributes[ $attr_key ] ) ) {
				$clamped = elementary_form_clamp_optional_int( $attributes[ $attr_key ], $config[1], $config[2] );
				if ( null !== $clamped ) {
					$declarations[ $config[0] ] = $clamped . 'px';
				}
			}
		}

		$style_chunks = array();
		foreach ( $declarations as $prop => $val ) {
			$style_chunks[] = $prop . ':' . $val;
		}

		return array(
			'class' => implode( ' ', $classes ),
			'style' => implode( ';', $style_chunks ),
		);
	}
}

if ( ! function_exists( 'elementary_form_render_cf7_markup' ) ) {
	/**
	 * Safely renders the inner Contact Form 7 HTML for a published form ID.
	 *
	 * @param int $form_id Contact Form 7 post ID.
	 * @return string Rendered HTML or empty string.
	 */
	function elementary_form_render_cf7_markup( int $form_id ): string {
		if ( $form_id <= 0 || ! elementary_form_is_cf7_active() ) {
			return '';
		}

		$form_post = get_post( $form_id );
		if ( ! ( $form_post instanceof WP_Post ) || 'wpcf7_contact_form' !== $form_post->post_type || 'publish' !== $form_post->post_status ) {
			return '';
		}

		$rendered = do_shortcode( sprintf( '[contact-form-7 id="%d"]', $form_id ) );
		return is_string( $rendered ) ? trim( $rendered ) : '';
	}
}

if ( ! function_exists( 'elementary_form_render_block' ) ) {
	/**
	 * Dynamic block render callback for elementary/form.
	 *
	 * @param array<string, mixed> $attributes Block attributes.
	 * @return string
	 */
	function elementary_form_render_block( array $attributes ): string {
		$form_id   = isset( $attributes['formId'] ) ? absint( $attributes['formId'] ) : 0;
		$form_html = elementary_form_render_cf7_markup( $form_id );

		if ( '' === $form_html ) {
			return '';
		}

		$context    = elementary_form_build_wrapper_context( $attributes );
		$extra_args = array(
			'class' => $context['class'],
		);

		if ( '' !== $context['style'] ) {
			$extra_args['style'] = $context['style'];
		}

		$wrapper_attributes = get_block_wrapper_attributes( $extra_args );

		return sprintf(
			'<div %1$s>%2$s</div>',
			$wrapper_attributes,
			$form_html
		);
	}
}

if ( ! function_exists( 'elementary_form_register_block' ) ) {
	/**
	 * Registers the Elementary Form block type from compiled build metadata.
	 */
	function elementary_form_register_block(): void {
		$build_dir = __DIR__ . '/build';
		if ( file_exists( $build_dir . '/block.json' ) ) {
			register_block_type(
				$build_dir,
				array(
					'render_callback' => 'elementary_form_render_block',
				)
			);
		}
	}
}
add_action( 'init', 'elementary_form_register_block' );

if ( ! function_exists( 'elementary_form_rest_can_edit' ) ) {
	/**
	 * Permission check for block editor REST endpoints.
	 *
	 * @return bool
	 */
	function elementary_form_rest_can_edit(): bool {
		return current_user_can( 'edit_posts' );
	}
}

if ( ! function_exists( 'elementary_form_rest_get_forms' ) ) {
	/**
	 * Returns Contact Form 7 status, active site body font token, and published CF7 forms.
	 *
	 * @return WP_REST_Response
	 */
	function elementary_form_rest_get_forms(): WP_REST_Response {
		$cf7_active = elementary_form_is_cf7_active();
		$forms_list = array();

		if ( $cf7_active ) {
			$posts = get_posts(
				array(
					'post_type'      => 'wpcf7_contact_form',
					'post_status'    => 'publish',
					'posts_per_page' => 100,
					'orderby'        => 'title',
					'order'          => 'ASC',
					'no_found_rows'  => true,
				)
			);

			foreach ( $posts as $form_post ) {
				if ( $form_post instanceof WP_Post ) {
					$title        = '' !== trim( $form_post->post_title )
						? $form_post->post_title
						: sprintf(
							/* translators: %d: Contact Form 7 form ID. */
							__( 'Untitled Form #%d', 'elementary-form' ),
							$form_post->ID
						);
					$forms_list[] = array(
						'id'    => absint( $form_post->ID ),
						'title' => sanitize_text_field( $title ),
					);
				}
			}
		}

		return rest_ensure_response(
			array(
				'cf7Active'      => $cf7_active,
				'siteFontFamily' => elementary_form_get_site_font_family(),
				'forms'          => $forms_list,
			)
		);
	}
}

if ( ! function_exists( 'elementary_form_rest_get_preview' ) ) {
	/**
	 * Returns pure inner Contact Form 7 HTML for live 1:1 editor canvas previewing.
	 *
	 * @param WP_REST_Request $request REST request object.
	 * @return WP_REST_Response
	 */
	function elementary_form_rest_get_preview( WP_REST_Request $request ): WP_REST_Response {
		$form_id = absint( $request->get_param( 'id' ) );
		$html    = elementary_form_render_cf7_markup( $form_id );

		return rest_ensure_response(
			array(
				'html' => $html,
			)
		);
	}
}

if ( ! function_exists( 'elementary_form_register_rest_routes' ) ) {
	/**
	 * Registers block editor REST API routes for Elementary Form.
	 */
	function elementary_form_register_rest_routes(): void {
		register_rest_route(
			'elementary-form/v1',
			'/forms',
			array(
				'methods'             => WP_REST_Server::READABLE,
				'callback'            => 'elementary_form_rest_get_forms',
				'permission_callback' => 'elementary_form_rest_can_edit',
			)
		);

		register_rest_route(
			'elementary-form/v1',
			'/preview/(?P<id>\d+)',
			array(
				'methods'             => WP_REST_Server::READABLE,
				'callback'            => 'elementary_form_rest_get_preview',
				'permission_callback' => 'elementary_form_rest_can_edit',
				'args'                => array(
					'id' => array(
						'required'          => true,
						'sanitize_callback' => 'absint',
						'validate_callback' => static function ( $param ): bool {
							return is_numeric( $param ) && intval( $param ) > 0;
						},
					),
				),
			)
		);
	}
}
add_action( 'rest_api_init', 'elementary_form_register_rest_routes' );

/**
 * Displays a deprecation notice on the Plugins screen directing administrators to Elementary Blocks.
 */
if ( ! function_exists( 'elementary_form_deprecation_admin_notice' ) ) {
	function elementary_form_deprecation_admin_notice() {
		$screen = function_exists( 'get_current_screen' ) ? get_current_screen() : null;
		if ( ! $screen || 'plugins' !== $screen->id || ! current_user_can( 'install_plugins' ) ) {
			return;
		}

		$install_url = admin_url( 'plugin-install.php?s=Elementary+Blocks&tab=search&type=term' );
		?>
		<div class="notice notice-warning is-dismissible">
			<p>
				<strong><?php echo esc_html( 'Elementary Form' ); ?>:</strong>
				<?php echo esc_html__( 'Standalone development of this plugin has ended and continues as Elementary Blocks.', 'elementary-form' ); ?>
				<a href="<?php echo esc_url( $install_url ); ?>"><?php echo esc_html__( 'Install Elementary Blocks', 'elementary-form' ); ?></a>
				|
				<a href="<?php echo esc_url( 'https://wordpress.org/plugins/elementary-blocks/' ); ?>" target="_blank" rel="noopener noreferrer"><?php echo esc_html__( 'WordPress.org', 'elementary-form' ); ?></a>
				|
				<a href="<?php echo esc_url( 'https://github.com/elementary-agency/elementary-blocks' ); ?>" target="_blank" rel="noopener noreferrer"><?php echo esc_html__( 'GitHub', 'elementary-form' ); ?></a>
			</p>
		</div>
		<?php
	}
}
add_action( 'admin_notices', 'elementary_form_deprecation_admin_notice' );
