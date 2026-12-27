=== Elementary Form – Visual Form Styler for FSE ===
Contributors: elementaryagency
Tags: form, contact-form-7, cf7, fse, gutenberg
Requires at least: 6.5
Tested up to: 7.2
Requires PHP: 7.4
Stable tag: 1.1.2
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

FSE-native visual form styler block for Contact Form 7 with Font Library typography, responsive widths, shadows, and full button control.

== Description ==

**IMPORTANT — Discontinued & Moved to Elementary Blocks:** Standalone development of **Elementary Form** has ended. Active development continues in **[Elementary Blocks](https://wordpress.org/plugins/elementary-blocks/)** ([GitHub Repository](https://github.com/elementary-agency/elementary-blocks)).

To migrate without losing existing form styles, deactivate Elementary Form first, then install and activate Elementary Blocks — your existing elementary/form blocks are recognized automatically.

**Elementary Form** is a lightweight, control-first Gutenberg block built natively for WordPress Full Site Editing (FSE) and modern block themes. It lets you visually style **Contact Form 7** forms directly inside the Block Editor and Site Editor—without writing custom CSS or loading external frontend JavaScript.

Unlike passive wrappers that break under aggressive theme resets or leak `<label>` styles into nested form controls, Elementary Form isolates **Field Labels**, **Inputs / Select / Textarea**, **Submit Button**, and **Validation Notices** into four independent typography and color layers.

= Key Features =

* **Native WP Font Library Integration:** Select any font installed in your site's WordPress Font Library, `theme.json` presets, or clean system font stacks independently for Labels, Inputs, Submit Button, and Validation Notices. No external CDN requests or GDPR overhead.
* **Responsive Container Width & Multi-Column Grid (`D / T / M`):** Configure centered percentage container widths (`20%–100%`, default `100%`) and `1 Column` / `2 Columns (Auto)` field layouts independently for Desktop (`1025px+`), Tablet (`768px–1024px`), and Mobile (`0–767px`).
* **Shadows & Border Hover Transitions:** Apply normal and hover box-shadow presets, custom alpha shadow colors, and hover border colors across the outer form container, input fields, and submit button (with optional `-2px` hover lift).
* **Cloudflare Turnstile & Captcha Spacing Cleanup:** Automatically strips empty HTML5 `<p>` and `<br>` spacing artifacts injected around Turnstile/Captcha widgets, renders a live `65px` Turnstile preview in the editor, and provides dedicated top-spacing sliders for both Captcha and Submit Button.
* **100% Editable Submit Button:** Full control over button typography, normal and hover colors (text, background, border), shadows, padding, border width, border radius, width modes (`Auto`, `Full 100%`, `Custom Min-Width`), and alignment (`Left`, `Center`, `Right`).
* **Multi-Origin Color Palettes:** Access your active **Theme** palette, **Custom** Global Styles colors, and **WordPress Default** swatches with full alpha transparency support.
* **Live Canvas State Simulator:** Preview and style `Normal`, `Error` (invalid field borders, inline tips, error box), and `Success` states live inside the editor without submitting a real form.
* **Zero Frontend JS Overhead:** Enqueues `0 KB` of extra frontend JavaScript; Contact Form 7's native AJAX validation and submission engine runs untouched.

= Requirements =

* WordPress 6.5 or newer
* [Contact Form 7](https://wordpress.org/plugins/contact-form-7/) installed and activated

Elementary Form is an independent third-party plugin and is not affiliated with or endorsed by Contact Form 7.

= Source Code & Development =

Uncompiled ESNext/JSX and SCSS source files along with `@wordpress/scripts` build instructions are publicly available on GitHub:
https://github.com/elementary-agency/elementary-form

== Installation ==

1. Ensure **Contact Form 7** is installed and active on your site.
2. Upload the `elementary-form` folder to `/wp-content/plugins/` or install `elementary-form.zip` via **Plugins > Add New Plugin > Upload Plugin**.
3. Activate **Elementary Form** through the **Plugins** screen in WordPress.
4. Insert the **Elementary Form** block inside the Block Editor or Site Editor (`Appearance > Editor`), choose a form, and customize its layout, typography, and colors.

== Changelog ==

= 1.1.2 =
* Discontinued standalone plugin: active development has moved to Elementary Blocks (https://wordpress.org/plugins/elementary-blocks/).
* Added migration guidance and Plugins screen notice directing users to Elementary Blocks (https://github.com/elementary-agency/elementary-blocks).

= 1.1.1 =
* Fixed invalid field border specificity across Soft Filled and Underline block style variations.
* Improved default textarea starting height while preserving full width and vertical drag-resizing.

= 1.1.0 =
* Added responsive percentage Container Width (`20%–100%`, default `100%`) across Desktop, Tablet, and Mobile synced with Gutenberg's device preview switcher.
* Added per-device (`D / T / M`) `1 Column` / `2 Columns` grid selection.
* Added Container, Input, and Submit Button shadow presets, custom alpha shadow colors, hover border colors, and optional button hover lift (`-2px`).
* Fixed Cloudflare Turnstile / HTML5 `<p>`-split extra spacing, added 1:1 editor Turnstile preview box, and added dedicated Captcha & Submit Button top-spacing controls.

= 1.0.0 =
* Initial release with full WP Font Library typography, multi-origin FSE color palettes, live Normal/Error/Success state simulator, 3 block style variations, and 100% editable submit button controls.

== Upgrade Notice ==

= 1.1.2 =
Standalone development has ended. Active development continues as Elementary Blocks (https://wordpress.org/plugins/elementary-blocks/).
