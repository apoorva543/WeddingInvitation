# Meera & Aarav — Wedding Invitation Website

## Files Included
- `index.html` — Semantic page structure across all 10 invitation sections.
- `styles.css` — Deep midnight-navy & champagne-gold styling, Italianno cursive + Cinzel Decorative festive date typography, squoval event cards, and responsive layout.
- `script.js` — 120fps 4-cornered star sparkle cursor, gentle falling flower petals, solid swipe-to-scratch foil card, curved scroll-growing timelines, coverflow gallery, RSVP handler, and Lantern Wishes Sky.
- `assets/` — Drop your real images here using the filenames below (the site shows styled fallbacks until you add them):
  - `assets/event-engagement.jpg`
  - `assets/event-haldi.jpg`
  - `assets/event-wedding.jpg`
  - `assets/event-reception.jpg`
  - `assets/gallery-1.jpg` through `assets/gallery-5.jpg`

## Save RSVPs and Wishes to a Spreadsheet
The site can append submissions to a Google Sheet. The Apps Script creates two tabs on first use: `RSVP` and `Wishes`. To set it up:

1. Create a Google Sheet to hold the submissions.
2. In the sheet, open **Extensions → Apps Script** and replace the editor contents with [`Code.gs`](./Code.gs).
3. Select **Deploy → New deployment → Web app**. Set **Execute as** to yourself and **Who has access** to **Anyone**, then deploy and authorize it.
4. Copy the deployed web app URL (ending in `/exec`) into `GOOGLE_APPS_SCRIPT_URL` at the top of `script.js`.
5. Reload the invitation. RSVP and wish submissions will be added to the matching sheet tab. The lantern sky reads wishes from the `Wishes` tab on load and syncs every 30 seconds, so removed rows disappear from the UI. In the Google Sheet, use **File → Download → Microsoft Excel (.xlsx)** to keep a local Excel copy.

If you update `Code.gs` after deployment, replace the code in Apps Script, save, then open **Deploy → Manage deployments**, edit the existing deployment, choose **New version**, and deploy again. This keeps the current `/exec` URL.

The web app URL is public so guests can submit without signing in. The website waits for an Apps Script confirmation and keeps the entry on-screen if the request fails. Do not collect sensitive information in these forms. When the URL is empty, the site stays in demo mode and does not save to the shared sheet.

## Running in VS Code
Open `index.html` directly or use **Open with Live Server**. No build step is required.
