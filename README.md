# spirituality_ancient_path_that_should_have_been_taken_from_beginning
spirituality alternate ancient path that should have been taken from beginning before material tooling path was chosen.


## Alerts and installation

Run `node index.js` and open `/` for the existing content form. The **Alerts & announcements** form below it creates plain-text messages using the same `FORM_PASSWORD`. Choose a reading page or all pages, an optional popup, and an optional expiry. Alerts appear in the site's **Alerts** inbox; popup read state is local to each browser. Publishing/hiding/restoring alerts updates `public/alerts.json` locally. Publishing, hiding, and restoring alerts trigger the same automatic Git commit and push as article submissions, updating the separately hosted static site through its deployment workflow. No browser push-notification service is used.

Readers can install from **Reader → Install app**, or their browser's install/Add to Home Screen menu. Use HTTPS in production; localhost also works for development. The app launches `/index.html`, never the submission form. The service worker caches the four reading pages and UI assets, uses the network first for fresh content, and excludes submission forms, POST requests, and media attachments. Reading progress and pins stay in local browser storage; use reader backups to move them across devices. This does not back up media for offline use.

Serve `public/` at the domain root or under a GitHub Pages project path. Asset links, alerts, installation, and offline caching resolve within that site directory. If changing the service worker's offline asset list, increment its cache version. Run `npm test` for alerts and offline-cache checks. Test actual installation in a supported browser after deployment.

Admin **Hide alert** retains the message and removes it from the published inbox. **Restore alert** makes it visible again. The reader-side Hide control affects only that browser. No admin action permanently deletes an alert.


## Article collections

Ancient, Direct, and Etc. now show **V2 — Current collection** first and **V1 — Earlier collection** below it. Existing article text stays in V1, initially collapsed. Readers can open either parent; article links and Continue reveal the appropriate parent automatically. Each browser remembers parent expansion with the rest of its reading settings.

The submission form's **Parent collection** defaults to **V2**. Choose V1 or Both when needed; Top/Bottom applies inside each chosen parent. Submissions to Both share their text and media but have separate stable article links for each version. New versioned submissions do not change old V1 link IDs. The home page is unchanged because it has no article collection.

Alerts recognize HTTP(S) and `www.` links in message text. The admin form also accepts an optional URL and link label; when a URL is supplied the message body is optional. Separate URLs accept HTTP(S), with HTTPS added to a bare domain.

Article URLs in alerts can be pasted from either the server or GitHub Pages, or entered as `ancient.html?article=…`. They open on the reader’s current site and preserve the article ID. External URLs keep their original destination.
