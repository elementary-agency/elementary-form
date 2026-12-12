=== Elementary Form – Visual Form Styler for FSE ===
Contributors: elementaryagency
Tags: form, contact-form-7, cf7, fse, gutenberg
Requires at least: 6.4
Tested up to: 7.2
Requires PHP: 7.4
Stable tag: 1.0.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Lightweight, FSE-native visual form styler block for Contact Form 7 with Font Library typography, theme palettes and full submit button control.

== Description ==

**Elementary Form** is a lightweight, control-first Gutenberg block built natively for WordPress Full Site Editing (FSE) and modern block themes. It lets you visually style **Contact Form 7** forms directly inside the Block Editor and Site Editor—without writing custom CSS or loading external frontend JavaScript.

Unlike passive wrappers that break under aggressive theme resets or leak `<label>` styles into nested form controls, Elementary Form isolates **Field Labels**, **Inputs / Select / Textarea**, **Submit Button**, and **Validation Notices** into four independent typography and color layers.

= Key Features =

* **Native WP Font Library Integration:** Select any font installed in your site's WordPress Font Library, `theme.json` presets, or clean system font stacks independently for Labels, Inputs, Submit Button, and Validation Notices. No external CDN requests or GDPR overhead.
* **Complete Typography Control:** Customize font family, font size (`px`, `rem`, `em`), font weight (`300–900`), font style (`normal` / `italic`), line height, letter spacing, and text transform per form layer.
* **100% Editable Submit Button:** Full control over button typography, normal and hover colors (text, background, border), padding, border width, border radius, width modes (`Auto`, `Full 100%`, `Custom Min-Width`), and alignment (`Left`, `Center`, `Right`).
* **Multi-Origin Color Palettes:** Access your active **Theme** palette, **Custom** Global Styles colors, and **WordPress Default** swatches with full alpha transparency support.
* **Live Canvas State Simulator:** Preview and style `Normal`, `Error` (invalid field borders, inline tips, error box), and `Success` states live inside the editor without submitting a real form.
* **Responsive Grid & Block Styles:** Switch between `1 Column` and `2 Columns (Auto)` desktop layouts (or use `.ef-row`, `.ef-col-2`, `.ef-col-3`, `.ef-col-full` helper classes inside CF7) and pick from `Outlined`, `Underline`, or `Soft Filled` block styles.
* **Native FSE Container Supports:** Use core Gutenberg Controls for outer background, gradients, padding, margin, border, shadow, and wide/full alignments—or leave untouched for zero wrapper bloat inside your own containers.
* **Zero Frontend JS Overhead:** Enqueues `0 KB` of extra frontend JavaScript; Contact Form 7's native AJAX validation and submission engine runs untouched.

= Requirements =

* WordPress 6.4 or newer
* [Contact Form 7](https://wordpress.org/plugins/contact-form-7/) installed and activated

= Source Code & Development =

Uncompiled ESNext/JSX and SCSS source files along with `@wordpress/scripts` build instructions are publicly available on GitHub:
https://github.com/elementary-agency/elementary-form

== Installation ==

1. Ensure **Contact Form 7** is installed and active on your site.
2. Upload the `elementary-form` folder to `/wp-content/plugins/` or install `elementary-form.zip` via **Plugins > Add New Plugin > Upload Plugin**.
3. Activate **Elementary Form** through the **Plugins** screen in WordPress.
4. Insert the **Elementary Form** block inside the Block Editor or Site Editor (`Appearance > Editor`), choose a form, and customize its typography and colors.

== Frequently Asked Questions ==

= Does this plugin load external fonts from Google Fonts CDN? =

No. Elementary Form reads the fonts already registered on your site via WordPress **Font Library** (`Site Editor > Styles > Typography`), your active theme's `theme.json`, and native system font stacks. This keeps your pages fast and 100% GDPR-friendly.

= Why don't my uppercase or italic label styles leak into the input text? =

Contact Form 7 wraps `<input>` elements inside `<label>` tags by default. Elementary Form explicitly isolates `.wpcf7-form-control-wrap`, inputs, checkboxes/radios, and error tips so your label typography never bleeds into user input fields.

= Should I wrap the block in a Group container for outer borders and shadows? =

Either workflow works. Elementary Form enables native Gutenberg `background`, `padding`, `margin`, `border`, and `shadow` supports directly on the block. If you don't set them, zero extra outer box styles are output, so you can freely nest it inside any Group or Column container.

== Changelog ==

= 1.0.0 =
* Initial release with full WP Font Library typography, multi-origin FSE color palettes, live Normal/Error/Success state simulator, 3 block style variations, and 100% editable submit button controls.