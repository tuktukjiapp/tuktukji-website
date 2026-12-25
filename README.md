# TukTukJi App website (front-end only)

Plain HTML, CSS and JavaScript. No server code, no database. Works on any static host
(Netlify, Vercel, GitHub Pages, Cloudflare Pages, or any shared hosting).

## Preview locally
Open `index.html` in a browser, or run a tiny server in this folder:
    python -m http.server 8000      then open http://localhost:8000

## Edit
- Settings (phone, WhatsApp, email, socials, launch date, store links): `assets/js/config.js`
- Texts in English / Arabic / French: `assets/js/i18n.js`
- Colours: top block of `assets/css/style.css`
- Font: DM Sans (Cairo for Arabic). Icons: Lucide, Ionicons and Material Community Icons, embedded at the top of `index.html`

## Pages
index.html (home), terms.html (Terms of Use), privacy.html (Privacy Policy). Legal texts are in assets/js/i18n.js under "legal".

## Images (put them in assets/img/ with exactly these names)
| File            | Where                                              | Suggested size |
|-----------------|----------------------------------------------------|----------------|
| logo-white.svg  | tuk-tuk icon in the header                         | SVG            |
| logo-on-lime.svg| black tuk-tuk on lime, footer badge                | SVG            |
| hero-photo.jpg  | full-screen hero photo (replaces the pixel map)    | 2400x1400      |
| banner.jpg      | wide image under the services                      | 2100x900       |
| banner-baalbek.jpg | spare image (temple + tuk-tuk), not used        | 2100x900       |
| driver.jpg      | drivers section                                    | 1000x1200      |
| og.jpg          | preview when the link is shared                    | 1200x630       |
| favicon.svg     | browser tab icon (black tuk-tuk on lime)           | SVG            |

A missing image shows a striped placeholder with its name.
