# Moving don-giovanni-leipzig.de to the new design: step by step

Checked on 14 Dec 2026, from the outside only. I had no access to the restaurant's hosting, so anything marked **ask the owner** must be confirmed before you start.

## What the current site runs on

| Part | What it is now | Source |
|---|---|---|
| Website | **WordPress** with the Yoast SEO plugin and Google Site Kit | page source, sitemaps |
| Web server | One IP address, `92.205.108.72`, used by both `don-giovanni-leipzig.de` and `www.` (TTL 600). The range most likely belongs to GoDaddy / Host Europe. | DNS |
| Domain DNS | Telekom / T-Online name servers (`dns01-tld.t-online.de`, `dns02-tld.t-online.de`) | DNS |
| Email | **Microsoft 365** (MX `dongiovannileipzig-de0i2b.mail.protection.outlook.de`) | DNS |
| Reservations | OpenTable, restaurant ID 95538. These are plain links, so nothing needs to move. | page |
| Vouchers | Page `/gutschein-don-giovanni-leipzig/`, shop run by Hot!Voucher | page |
| Online orders | Page `/online-bestellen/` on WordPress. The ordering provider isn't visible from outside. | page |
| Google | Search Console is verified with a meta tag (through Site Kit) | page source |

**Pages on the current site (14 in the sitemap, plus AGB):**
`/`, `/speisekarte/`, `/getraenkekarte/`, `/online-bestellen/`, `/gutschein-don-giovanni-leipzig/`, `/weihnachtsfeier-leipzig/`, `/glutenfreie-pizza-pasta-leipzig/`, `/karriere-ausbildung-don-giovanni-hotel-ristorante-leipzig/`, `/restaurant-don-giovanni-leipzig-italienische-kueche-pizza/` and its four sub-pages (`catering/`, `hochzeiten/`, `candle-light-dinner/`, `kochkurs-leipzig-italienischer-kochkurs-im-don-giovanni/`), `/privacy-policy/` (Impressum and Datenschutz), `/agb/`.
It also links three PDFs under `/wp-content/uploads/`: the catering list, the funeral-reception menu and the daily menu (Tageskarte).

## The plan I recommend: replace only the homepage

The new design is a one-page homepage. It links to the existing WordPress pages for catering, weddings, cooking classes, Candle-Light, vouchers, online ordering, the Impressum and the AGB. So the safest way is to **put the new homepage in front of WordPress and keep WordPress running behind it** for every other page.

What this gives you:

- No DNS change and no new host.
- Email is never touched.
- Every old link and Google ranking keeps working.
- The legal pages stay where they are.
- The owner can still edit the sub-pages in WordPress as before.
- Going back takes one click: delete one file.

### Before you start (one week ahead)

1. **Ask the owner** for:
   - the hosting login (the company behind `92.205.108.72`);
   - the WordPress admin login;
   - permission in writing (an email is enough) to change the website.
2. **Get the photos licensed.** The images in the new design are copies from the current site. Ask the owner, or the photographer if the photos weren't made in-house, to confirm you may reuse them.
3. **Fix the legal items** in `AUDIT.md` section 4:
   - The privacy policy must name the hosting and the providers the new homepage links to.
   - The Impressum still links to the closed EU dispute-resolution platform. That link needs to go.
   - Have these checked by a lawyer. Don't write them yourself.
4. **Choose the version that goes live:**
   - The `index.html` design is ready for production today.
   - The extras in `test.html` (3D pizza, Google Sheet menu, vouchers section, map) need a production build first. I can make one.
5. **Add the missing links** so no page is left orphaned. The new homepage doesn't link to Getränkekarte, Glutenfrei, Karriere, Weihnachtsfeier or the Tageskarte PDF yet. Tell me and I'll add them.

### Make the launch build

6. In the build, **remove the `noindex` line** (`<meta name="robots" content="noindex, nofollow">` in `source/template.html`). If you forget this, Google drops the homepage.
7. **Add the Search Console tag** to the new homepage's `<head>`, so Google keeps the site verified:
   `<meta name="google-site-verification" content="CHWvl7esqogNVr2IHg44PBkzUQLEG9WGdJywIPUpjjk">`
8. Rebuild with `python3 -I source/build.py <photos> source/fonts site` and check that `site/` contains `index.html` and `assets/`. Ask me and I'll do steps 6 to 8.

### Back up (the day before)

9. In the hosting panel, **download a full backup**: all files in the web folder, plus a database export (phpMyAdmin, "Export"). Also save a copy of WordPress's `.htaccess` on your computer.
10. In WordPress, install nothing and update nothing on launch day. Keep the change small.

### Launch (a quiet weekday morning, about 30 minutes)

11. Upload by FTP/SFTP or the host's file manager into the **same folder as WordPress** (the one with `wp-config.php`):
    - `site/index.html` becomes `index.html` next to WordPress's `index.php`;
    - `site/assets/` becomes `assets/`. WordPress doesn't use that folder name, so nothing clashes.
12. Open WordPress's `.htaccess` and add these lines **at the very top, above `# BEGIN WordPress`**:

    ```apache
    # New homepage (static); WordPress still serves every other page
    DirectoryIndex index.html index.php

    <Files "index.html">
      <IfModule mod_headers.c>
        Header always set X-Content-Type-Options "nosniff"
        Header always set Referrer-Policy "strict-origin-when-cross-origin"
        Header always set Content-Security-Policy "frame-ancestors 'self'; object-src 'none'; base-uri 'none'; upgrade-insecure-requests"
      </IfModule>
    </Files>
    AddType font/woff2 .woff2
    AddType image/webp .webp
    ```

    These headers apply to the new homepage only, so the WordPress admin isn't affected. Don't copy `site/.htaccess` over WordPress's: that would break every other page.
13. In WordPress, go to **Settings → Reading** and leave "Your homepage displays" as it is. The `index.html` file wins for `/` on its own.

### Check right after (10 minutes, on your phone too)

14. Check these pages:
    - `https://www.don-giovanni-leipzig.de/` shows the new design with the padlock (HTTPS).
    - `/speisekarte/`, the catering page, `/gutschein-don-giovanni-leipzig/`, `/online-bestellen/`, `/privacy-policy/` and `/agb/` still open the old pages.
    - The OpenTable button, the call button, Instagram, Facebook and the map link all work.
    - `https://don-giovanni-leipzig.de/` (without www) goes to the same homepage.
15. Send a test email to `mail@don-giovanni-leipzig.de`. It should arrive as usual, since nothing about email changed.
16. In **Google Search Console**: run URL Inspection on the homepage, then "Request indexing". Check that the sitemap `sitemap_index.xml` still reads as "Success".

### If something is wrong

17. Delete `index.html` from the server, or rename it to `index-new.html`. WordPress's homepage is back immediately. Then remove the lines you added to `.htaccess`.

### The week after

18. Check Search Console for new 404 errors and check the homepage on PageSpeed Insights.
19. Keep the backup from step 9 for at least three months.

## Later: dropping WordPress completely (optional)

Only do this once the sub-pages have been rebuilt in the new design. Then:

- **Redirect each old URL with a 301** to its new place, for example:
  - `/speisekarte/` → `/#speisekarte`
  - the catering, weddings, cooking-class and Candle-Light pages → their new pages, or `/#feiern`
  - `/restaurant-don-giovanni-leipzig-italienische-kueche-pizza/` → `/#haus`
- **Keep the three PDFs at their exact paths**, because they are linked from outside.
- **Move the legal pages first.** The Impressum and Datenschutz must stay on this domain.
- **Never touch the MX, autodiscover, SPF (TXT), DKIM or DMARC records.** Those are the Microsoft 365 email. If you ever move hosts or change the A record, copy every existing DNS record first and change only the A records for `@` and `www`, after lowering the TTL a day before.
- Online ordering has to keep working. Find out which provider runs `/online-bestellen/` before removing WordPress.
