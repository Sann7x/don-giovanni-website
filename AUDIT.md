# Don Giovanni website: audit and repair report

Date: 14 December 2026. Scope: the redesign concept `index.html` (the version saved in `Downloads\don-giovanni-photos`).

**Update, 14 Dec 2026 (design round 3):** the visual design was redone: a Pompeian-red hero, a full-width wordmark, arch-framed photos, a framed menu card whose photo follows the section you're reading, a large "48" section for the pizza, and an events list whose photo changes as you point at or tab to each item. Every fix in this report was carried over, and all checks were run again on the new design (results below).

**This report is not legal advice.** Items marked **Legal check** need confirmation from a lawyer or the business owner. Passing automated checks does not make the site legally compliant.

---

## 1. What you now have

| File | Purpose |
|---|---|
| `index.html` | Single-file preview. Photos and fonts are embedded (4.8 MB). Opens offline in any browser. Use it for viewing and sharing the concept, not for hosting. |
| `site/` | **Production version** for a web server. `index.html` is 75 KB; images are WebP in two sizes; fonts are self-hosted; `.htaccess` holds the security and caching headers; the font licences are included. |
| `source/` | Editable source. Edit `template.html` (layout), `menu.js` (menu and prices) or `page.js` (behaviour), then run `python3 -I build.py <photos folder> source/fonts <output folder>`. Both versions are rebuilt. |
| `AUDIT.md` | This report. |

The design, layout, typography, colours, motion and DE/EN switch are unchanged, except where a fix below required a change.

---

## 2. Issues found and fixed

### Accessibility (WCAG 2.2 AA)
| Issue | Severity | Fix |
|---|---|---|
| Grey labels (kickers, hours labels, menu notes) failed contrast: 13 elements below 4.5:1 | High | Grey darkened from `#7b6e62` to `#665a4f`. Footer small print raised from 45% to 66% opacity. |
| The phone call/reserve bar sat outside any landmark | Medium | Now a `<nav>` labelled "Schnellzugriff" / "Quick actions". |
| Phone menu: the button pointed at the wrong element, focus didn't move into the menu, Escape didn't close it, and the page scrolled behind it | Medium | Fixed: `aria-controls` targets the nav, focus moves to the first link, Escape closes the menu and returns focus, and the page behind is locked. |
| On phones, tapping a menu link while the menu was open could land in the wrong place | Medium | Scrolling is unlocked first, then the page jumps. |
| Alt text and navigation labels stayed German in English mode | Medium | They now switch with the language, along with `<html lang>`, the page title and the meta description. |
| The language buttons had no language or full name | Low | Added `lang` and `aria-label` ("Deutsch" / "English"). |
| Footer legal links and menu-index links were smaller than the 24 px target size | Low | Enlarged. |
| The fixed phone bar could cover a focused element | Low | Added `scroll-padding-bottom` on phones (WCAG 2.4.11). |
| The menu index didn't announce which section is current | Low | Added `aria-current`. |

**Result:** axe-core (WCAG 2.0/2.1/2.2 A and AA, plus best practice) reports **0 violations** at 1440 px and 390 px, in German and in English. The original version had 13 contrast failures and 2 landmark issues.

### Functionality and robustness
| Issue | Severity | Fix |
|---|---|---|
| The whole menu (56 dishes) was built by JavaScript, so it was invisible without JS and weak for search engines | High | The menu is now written into the HTML at build time. The page JavaScript only adds enhancements. |
| "Today's hours" used the visitor's time zone, so a visitor abroad could see the wrong day | Medium | Uses Leipzig time (`Europe/Berlin`). |
| The Christmas and New Year's Eve strip would have stayed up into 2027 | Medium | Hides itself from 1 January 2027. Tested with a simulated date. |
| "heute geöffnet" claimed the restaurant is open even after closing time or on holidays | Low | Reworded to "Öffnungszeiten heute" / "today's hours". |
| The saved language value was used without checking it | Low | Only `de` or `en` is accepted. |
| Raw `&` in the menu, rows outside `<tbody>`, an inline style, and phone numbers that could break across lines | Low | Fixed. html-validate (recommended rules) now passes. |
| On a 320 px screen, long dish names pushed the page sideways | Low | Fixed: no sideways scrolling at 320, 390, 768, 1024 or 1440 px. |

### SEO
Added: canonical URL, Open Graph and Twitter tags with a 1200×630 share image, and `schema.org/Restaurant` structured data. The structured data covers the address, phone, email, opening hours, menu link, booking link and social profiles, all copied from the official site. The page title was shortened to 61 characters. The menu is now in the HTML.

The page is deliberately set to **`noindex, nofollow`** because it is a concept. Remove that line once it is deployed on the official domain, otherwise search engines won't list it.

### Security
| Item | Status |
|---|---|
| Content Security Policy | Added as a `<meta>` tag, with no `unsafe-inline` and no `unsafe-eval`. Inline styles and scripts are allowed only by SHA-256 hash. Production allows only `'self'`; the preview allows only `data:`. `object-src`, `base-uri` and `form-action` are `'none'`. No CSP violations were logged. |
| HTTP headers | `site/.htaccess`: HSTS, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, `frame-ancestors 'none'` (stops clickjacking; this only works as a real header), COOP and `upgrade-insecure-requests`. |
| External links | Every link that opens a new tab has `rel="noopener noreferrer"`. |
| DOM injection / XSS | The page script no longer uses `innerHTML`. No user input is read anywhere, and the only stored value (the language) is validated. |
| Third-party scripts | None. The page makes **0 requests** to other servers when it loads (measured). |
| Secrets / credentials | None in the code. |
| Mixed content | None. Every link is `https`, `tel:` or `mailto:`. |
| Forms | **There are no forms.** Reservations go to OpenTable and orders to the existing online-ordering page. I did not add a form or a fake backend. |

### Performance (production `site/`, measured locally without network throttling)
- First load: **under 180 KB**, with no requests to other servers. LCP 0.28 s at desktop width and 0.12 s at phone width. CLS **0**.
- Before: one 3.8 MB HTML file, with every photo inlined as base64 (33% larger than the files themselves) and no way to lazy-load.
- Images are WebP in 640/1280 px sizes (hero 800/1920 px) with `srcset`/`sizes`. Every image has `width`/`height` to prevent layout shift. Images below the fold are lazy-loaded. The hero has `fetchpriority="high"`.
- Fonts are self-hosted WOFF2 with `font-display: swap`, and the two main fonts are preloaded. There are no Google Fonts requests.
- Caching headers for images and fonts are set in `.htaccess`.

---

## 3. Tests actually run

Headless Chromium (Playwright), on both the production build (served over HTTP) and the single-file preview. **60 of 60 checks pass.** These include the new menu photo switching, and the events photo following both mouse hover and keyboard focus.

- Every image loads, at all sizes, including lazy images.
- Both fonts load from the page itself.
- Every in-page link has a target. The menu index jumps to Pasta and highlights it.
- DE→EN switches the text, `<html lang>`, the title and the alt text, and no German stays visible. The choice survives a reload. EN→DE works the same way.
- The header turns solid after the hero.
- At 320, 390 and 768 px the phone menu opens, moves focus in, closes with Escape, and its links jump to the right section.
- No sideways scroll at 320, 390, 768, 1024 or 1440 px. Every standalone control is at least 24×24 px.
- With reduced motion turned on, the hero text is visible immediately.
- The first Tab press reveals the skip link.
- No console errors or CSP violations.
- Content check: all 56 dishes and all 6 menu sections are present.

**External links** were opened in a real browser on 14 Dec 2026:
- The restaurant's own pages (Speisekarte, online ordering, Gutschein, Kochkurs, Catering, Hochzeiten, Candle-Light, Impressum/Datenschutz, AGB) all returned **200**.
- OpenTable opens the restaurant's booking page. Instagram and Facebook open the right profiles.
- Google Maps stopped at Google's cookie-consent screen, which I did not accept, so the final map pin is **not verified**.

**Not tested:** real phones and tablets, Safari/Firefox, a screen reader (NVDA/VoiceOver), and a live web server with the `.htaccess` headers. Automated accessibility tools catch roughly a third to a half of real-world issues, so a manual screen-reader pass is still recommended.

---

## 4. German / EU legal assessment

Status key: **Confirmed problem** = a technical fact. **Risk** = possible liability. **Legal check** = needs a lawyer or the owner.

### 4.1 Impressum (§ 5 DDG)
- **Confirmed:** the official site already has an Impressum "gemäß § 5 DDG" at `/privacy-policy/`. It lists the Inhaberin, address, phone, email, USt-IdNr. and the Aufsichtsbehörde (Stadt Leipzig, Ordnungsamt). The footer of this design now links to that page in one click, as the DDG requires. **I did not copy or invent any Impressum text.**
- **Confirmed problem (Medium):** that Impressum still links to the EU online dispute-resolution platform (`ec.europa.eu/consumers/odr`). The platform was shut down in July 2025, so the reference is out of date. **Action:** have it removed or updated. **Legal check.**
- **Owner must confirm:** that the Inhaberin, USt-IdNr. and Aufsichtsbehörde are current, and whether a Handelsregister entry or other legally required details apply.
- If this design goes live, the Impressum must be hosted on the same domain and stay linked in the footer.

### 4.2 Datenschutzerklärung (DSGVO) and TDDDG
- **Confirmed problem (High if the design goes live as is):** the current privacy policy describes **Cookiebot, Google Analytics 4 and Google Ads**. This design uses none of them, so the policy would no longer match the site. It also does not mention **OpenTable, Instagram, Facebook, Google Maps links or the hosting provider**. **Action:** rewrite the policy for the actual setup, covering:
  - hosting and server log files;
  - contact by email and phone;
  - external links to OpenTable, Instagram, Facebook, Google Maps and the online-ordering provider (no data is sent until the visitor clicks);
  - the language setting stored in the browser.

  **Legal check.**
- **Cookies / TDDDG § 25:** the design sets **no cookies** and loads no tracking. Only one value is stored: the language choice (`localStorage`, key `dg-lang`), and only after the visitor clicks DE or EN. This is very likely "unbedingt erforderlich" for a function the user asked for (§ 25 Abs. 2 Nr. 2 TDDDG), so no consent banner should be needed. **Legal check.** If analytics or ads are added later, a consent banner becomes mandatory **before** they load.
- **OpenTable reservations:** guests' booking data is processed by OpenTable. The owner should confirm that a data-processing agreement (Art. 28 DSGVO) or a joint-controller arrangement exists, and that the privacy policy names it. **Owner action.**

### 4.3 Google Fonts, Google Maps, YouTube
- **Fixed:** fonts are self-hosted, so visitor IP addresses are no longer sent to Google. This was the issue in LG München I, 20.01.2022.
- **Google Maps:** only a plain link, no embedded map, so nothing loads from Google until someone clicks. If an embedded map is ever wanted, it needs a two-click/consent solution.
- **YouTube:** not used.

### 4.4 Photos, logo and copyright (Risk: **High**)
- All 20 photos and the gold crest come from the restaurant's own website. **They were copied without a licence for this concept.** This is acceptable only while the concept stays private between you and the owner.
- **Before any public use:**
  - The owner must confirm they hold usage rights that cover this new site, for example from the photographer. Some filenames ("FraukeDirk_…") suggest an external photographer.
  - The owner must confirm whether the photographer has to be credited (§ 13 UrhG).
  - The kitchen photos show an identifiable person (Marilù Natale). Her consent (§ 22 KUG) must cover this use.
- The crest/logo is the restaurant's mark. Use it only with the owner's permission.
- **Do not publish this concept on a public URL** without the owner's written approval. It uses a real business's name, branding and photos. That is why it carries `noindex` and a "Redesign concept, not the official website" note.

### 4.5 Fonts
Bodoni Moda and Hanken Grotesk are licensed under the **SIL Open Font License 1.1**, which allows self-hosting and commercial use. The licence files are included in `site/assets/fonts/`. **No action needed.**

### 4.6 Menu-related consumer rules
- **Prices:** shown as "inkl. MwSt.", which is correct under PAngV.
- **Allergens (LMIV / VorlLMIEV) – Legal check, Medium:** the online menu has no allergen information. In the restaurant, allergen information may be given orally if written documentation is available. For **online orders**, it must be available before the order is placed; that happens on the separate ordering page, so check it there.
- **Additives (e.g. preservatives in salami and ham) – Legal check, Medium:** check whether additive labelling must appear on the online menu.
- **"Glutenfrei" claims – Risk, Medium:** under EU Regulation 828/2014, "glutenfrei" means at most 20 mg/kg. In a shared stone oven, cross-contact is a real risk. The DZG training is a good sign, but the owner should confirm that the gluten-free pizza and pasta meet the threshold, or reword the claim (for example, "aus glutenfreien Zutaten, Spuren möglich").
- I **removed** the original menu's line "Schumachers Leibgericht von 2006 aus Monza" from the Bistecca description. Using a celebrity's name to sell a dish can infringe his personality rights unless it is approved.

### 4.7 Accessibility law (BFSG) – Legal check
- The BFSG has applied since 28 June 2025 to "Dienstleistungen im elektronischen Geschäftsverkehr" (e-commerce services) for consumers.
- Micro-enterprises (fewer than 10 employees **and** at most €2 million turnover or balance sheet) are exempt for services.
- Here, booking and ordering happen on third-party pages, and this site only links to them.
- **Owner must confirm:** headcount and turnover. **Lawyer must confirm:** whether the BFSG applies. Either way, this design now passes automated WCAG 2.2 AA checks. If the BFSG applies, an accessibility statement (Barrierefreiheitserklärung) is also required. I have **not** written one, because it must describe the business's real situation.

### 4.8 Business identity
- Name, address, phone, email, opening hours, menu and prices all match the official website as read on 13–14 Dec 2026.
- **Owner must confirm:**
  - holiday and closing days (for example 24/25 Dec), which the "today's hours" line cannot know;
  - the holiday hours (11:00–22:00);
  - that the Christmas menu price (from €45) and the New Year's Eve times are still correct.

---

## 5. Information the business owner must provide

1. Written approval to use the photos, logo and name, plus photographer credits if required (**High**).
2. An updated Datenschutzerklärung that matches this site (**High, before launch**).
3. A corrected Impressum without the old ODR link, with every detail confirmed (**Medium**).
4. Headcount and turnover, for the BFSG decision (**Medium**).
5. Allergen and additive information, and confirmation of the gluten-free claim (**Medium**).
6. Closing days and holiday hours (**Low**).
7. Confirmation that the OpenTable data-processing agreement exists (**Medium**).

## 6. Third-party services needing configuration

- **Web host:** upload the contents of `site/` (including the hidden `.htaccess`). The server must use HTTPS. On a non-Apache server, set the same headers in that server's config.
- **Search engines:** remove the `noindex` line, then submit the site in Google Search Console.
- **OpenTable and online ordering:** nothing to configure on this site (plain links), but both providers must be named in the privacy policy.

## 7. Remaining risks, by severity

| Severity | Risk | Exact action |
|---|---|---|
| High | Photos and logo used without a confirmed licence | Get written usage rights from the owner and photographer before any public use |
| High | Privacy policy doesn't match the site | Have the privacy policy rewritten for this setup before launch |
| Medium | Outdated ODR link in the Impressum | Remove it or have a lawyer update it |
| Medium | Gluten-free claim | Verify ≤20 mg/kg or reword |
| Medium | Allergen / additive labelling | Lawyer to confirm what the online menu must show |
| Medium | BFSG applicability | Owner gives company size; lawyer decides; publish an accessibility statement if required |
| Low | "Today's hours" ignores holidays and closures | Owner supplies closing days; add them to `page.js` |
| Low | Accessibility only checked automatically | Do one screen-reader pass (NVDA + Firefox, VoiceOver + Safari) before launch |
