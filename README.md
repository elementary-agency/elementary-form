> [!IMPORTANT]
> **Obsolete — Continued as Elementary Blocks:** Standalone development of **Elementary Form** has ended. Active development continues in **[Elementary Blocks](https://wordpress.org/plugins/elementary-blocks/)**.
> - **WordPress.org:** https://wordpress.org/plugins/elementary-blocks/
> - **GitHub:** https://github.com/elementary-agency/elementary-blocks (`https://github.com/elementary-agency/elementary-blocks.git`)

# Elementary Form – Visual Form Styler for FSE

Lightweight, FSE-native WordPress Gutenberg block plugin for visually styling **Contact Form 7** forms with full **WordPress Font Library** typography, multi-origin theme color palettes, and 100% editable submit button controls.

* **Plugin URI:** https://github.com/elementary-agency/elementary-form
* **Author:** Elementary Agency (https://elementary.com.tr)
* **License:** GPL-2.0-or-later
* **Requires WordPress:** 6.5+ | **Requires Plugins:** `contact-form-7` | **Tested up to:** 7.2 | **Requires PHP:** 7.4+
* **Block:** `elementary/form` (`Elementary Form`)

## Key Features

* **Native WP Font Library Integration:** Assign any font installed in your site's WordPress Font Library, `theme.json` presets, or system font stacks independently to **Field Labels**, **Inputs / Select / Textarea**, **Submit Button**, and **Validation Notices**—with zero external CDN requests.
* **CF7 Label Leak Isolation:** Prevents decorative label typography (custom display fonts, italic, uppercase, letter-spacing) from bleeding into nested Contact Form 7 form controls and inline error tips.
* **100% Editable Submit Button:** Independent control over button typography, normal and hover colors (text, background, border), border width and radius, padding, width modes (`Auto`, `Full 100%`, `Min Width`), and alignment (`Left`, `Center`, `Right`).
* **Multi-Origin Color Palettes:** Pulls your active **Theme**, **Custom** (Global Styles), and **WordPress Default** palettes with full alpha transparency support.
* **Live Canvas State Simulator:** Preview and style `Normal`, `Error`, and `Success` form states directly inside the editor without submitting a real form.
* **Zero Frontend JS Overhead:** Enqueues `0 KB` of extra frontend JavaScript; outputs clean, scoped `--ef-*` CSS custom properties while leaving Contact Form 7's native AJAX engine untouched.
* **Native FSE Container Supports:** Built-in outer background, gradient, padding, margin, border, shadow, and wide/full alignment via Block API v3.

## CF7 Grid Helper Classes

In addition to the sidebar **1 Column** and **2 Columns (Auto)** switch, you can wrap specific fields inside your Contact Form 7 form template using built-in responsive grid classes:

```html
<div class="ef-row">
  <p><label>Full Name [text* your-name placeholder "Jane Doe"]</label></p>
  <p><label>Email Address [email* your-email placeholder "jane@example.com"]</label></p>
</div>

<p class="ef-col-full">
  <label>Message [textarea your-message placeholder "How can we help?"]</label>
</p>

<p>[submit "Send Message"]</p>
```

* `.ef-row` / `.ef-col-2` — 2-column grid on screens `640px` and wider (1 column on mobile).
* `.ef-col-3` — 3-column grid on screens `640px` and wider.
* `.ef-col-full` — Spans across all columns inside a multi-column form.

## Development & Packaging

```bash
npm install
npm start        # Watch mode for local development
npm run build    # Compile production assets into /build
npm run package  # Build & generate clean elementary-form.zip
```

## Author

Developed and maintained by **Elementary Agency** (https://elementary.com.tr).

## License

Released under the [GPL-2.0-or-later](https://www.gnu.org/licenses/gpl-2.0.html) license.