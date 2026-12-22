# SilverScapes Website Theme Audit

Produced by `website-theme-agent`. Retrieved 2026-12-22 from `https://silverscapeslandscaping.com/` and `/pricing` (raw HTML + embedded CSS). `/services` and `/aboutcontact` were read as rendered text only. Tokens: `knowledge/web/design-tokens.json`.

## Sources

| URL | Read as | Notes |
|---|---|---|
| https://silverscapeslandscaping.com/ | HTML + inline CSS | GoHighLevel / LeadConnector funnel page; theme lives in `:root` CSS variables |
| https://silverscapeslandscaping.com/pricing | HTML + inline CSS | Same variables; dark overlay sections with white text |
| https://silverscapeslandscaping.com/services | rendered text | Section/heading structure only |
| https://silverscapeslandscaping.com/aboutcontact | rendered text | Voice and facts only |

## Palette (observed)

Site-defined variables: `--black #000000`, `--white #ffffff`, `--smoke #f5f5f5`, `--primary #37ca37`, `--secondary/--link-color #188bf6`, `--red #e93d3d`, `--orange #f6ad55`, brand orange `#FA8502`, brown `#7D4427`, lime `#A2C523`, forest `#476B00`, mint `#9ae6b4`, gray `#8E8E8E`, `--overlay rgba(0,0,0,.5)`.

Where used on the live pages:
- **Text:** black (`--text-color`) on white. Emphasis uses brand orange `#FA8502`.
- **Nav:** white bar, black Montserrat items, hover turns red `#e93d3d`.
- **Buttons:** red `#e93d3d` fill with black bold Montserrat text and 2px letter-spacing; black fill with white text and a mint `#9ae6b4` border; orange `#FA8502` fill with white text and mint border. All square corners, `15px 20px` padding.
- **Dark sections:** black or `rgba(0,0,0,.5)` panels with white text; thick 3px black (or white on dark) dividers.
- **Media:** videos and slideshows framed in 3px red; image slider radius 8px.
- The brown, lime, and forest custom colors are defined in the theme but not visibly applied on the fetched pages.

## Typography (observed)

- Headings/nav/buttons: **Montserrat**. Headline alt: **Open Sans** (`--headlinefont`). Body: **Lato** (`--contentfont`).
- Hero heading 52px desktop / 32px mobile, regular weight, 2px letter-spacing, soft text-shadow. Sub-headings 23-32px. Body paragraphs 20px, line-height 1.3em. Footer 14px. Nav 24px.

## Layout & spacing (observed)

- Section inner max-width **1170px**; sections stack as full-width bands with 20px vertical padding (hero 100px).
- Column rows are centered, single-column on mobile; breakpoints at 480px, 768px, 1024px.
- Header: centered logo (200px wide) above a centered nav bar. Footer: centered logo (300px), black button, 14px copy.

## Components seen

Header + nav, hero with large heading, service/portfolio sections with image sliders and video embeds, price-band blocks (three-column on the pricing page), bullet lists on dark panels, CTA buttons (estimate booking, pricing), social icon row (Facebook, Instagram, YouTube), testimonials block, chat bubble, estimator/booking forms (survey widgets), footer.

## Imagery

Real project photography and video slideshows, colored-pencil and graphite design drawings (the owner-provided collage), logo on white. Logo is served from the platform CDN (`assets.cdn.filesafe.space`); **no binary assets are copied into this repo**. [CONFIRM: permission and preferred logo file before the portal shows the logo.]

## Voice

Plainspoken, dependable, local, faith-adjacent warmth: "Service Honorably", "Our foundation is dependability", "We Truly Love our Customers", "Hear what they are saying". Sentences are short and direct. Prices are stated as bands with the factors that move them. The portal should match: plain words, concrete nouns, no hype.

## Accessibility observations

Contrast computed from observed colors (WCAG 2.x). Computed, not estimated.
- Black on white 21:1. Link blue `#188bf6` on white **3.46:1** (fails AA for normal text). Brand orange `#FA8502` on white **2.49:1** (fails; fill-only). Red `#e93d3d` on white 4.04:1 (borderline; fill with black text is 5.2:1). Black on orange 8.42:1. Forest `#476B00` on white 6.23:1. Gray `#8E8E8E` on white 3.28:1 (fails).
- Nav items are 24px with generous hit area; the site relies on platform focus styles. Not verified.

## Gaps / [CONFIRM]

- [CONFIRM: logo file, usage permission, and brand color specification from the owner]
- [CONFIRM: whether the brown/lime/forest variables are intended as the official brand palette]
- Not observed: favicon, hover states beyond nav, form styling, mobile menu appearance, the full services page markup.
- Fonts are referenced by name; the actual webfont loading was not verified.

## Recommended mapping for the demo portal

- Keep the site's structure: white page, thick black dividers, square-cornered buttons, Montserrat headings, Lato body, 1170px container.
- Use **forest `#476B00`** for headings and links on light surfaces, **brand orange as a fill** (badges, focus ring, accent bars) with black text, and the site's **red as the CTA fill** with black text.
- Add a warm **paper `#fff7e8`** surface for pencil drawings so the plan reads as a sheet on a table.
- Use a distinct purple for `[CONFIRM]` markers so unknowns never look like facts.
- Fonts: system stack first; Montserrat/Lato optional enhancement.
