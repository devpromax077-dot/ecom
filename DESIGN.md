# Design system

Direction: **Routine-first.** The store's organising idea is the five-step routine (Cleanse, Tone, Treat, Moisturise, Protect). Shoppers see products as steps they can complete, not as an endless grid.

Look: blush pages with white cards, dark pink buttons, burgundy accents, soft rounded corners, large studio product shots. The name, tagline, logo colours and background are the owner's. The layout follows a reference the owner chose; copy and images are our own.

## Colour

| Token         | Hex                    | Role                                                     |
| ------------- | ---------------------- | -------------------------------------------------------- |
| background    | #E2C1B8                | page background (owner's choice)                         |
| primary       | #851133                | logo, links, accents, homepage strip                     |
| primary-hover | #690C27                | hover and pressed primary                                |
| leaf          | #7C963A                | the leaves in the logo only: too light for text on blush |
| rose          | #B0305C, hover #8F2249 | main buttons                                             |
| ink           | #1C1A19                | headings, body text                                      |
| accent        | #F2B441                | badges (always with ink text)                            |
| petal         | #F6E9E5                | hover fills, image placeholders                          |
| surface       | #F4E6E1                | panels and alternating sections                          |
| muted         | #544844                | secondary text                                           |
| line          | #75645E                | control borders (non-text)                               |
| divider       | #D3AEA3                | hairlines                                                |
| success       | #17573B                | confirmations                                            |
| danger        | #9C1C15, hover #7C140F | errors, destructive actions                              |

Every text pairing is at least 4.5:1 (WCAG AA), on white and on blush.

## Logo

`BrandMark` shows the owner's logo, traced to SVG in `public/brand/`: `full` (checkout), `light` (burgundy footer) and `wide` (header; emblem beside the name so it stays readable in a short bar).

## Type

- Display and headings: **Fraunces** 500 and 600, with 600 italic for the hero accent (self-hosted, `@fontsource`).
- Body and UI: **Hanken Grotesk** (400, 500, 600, 700).
- Fluid scale (desktop to mobile): display 56 to 36px, H1 40 to 30px, H2 32 to 24px, H3 24 to 20px, body 16px, line-height 1.6.
- Prices use tabular figures when they're added.

## Space, shape, elevation

- 4px base scale. Section padding 64px on mobile, 96px on desktop. Every page, the header and the footer share one 1440px container.
- Product and collection pictures: 4:5 portrait (for example 1200 by 1500px). Small thumbnails crop to a square.
- Listing pages: centred title, no breadcrumb trail, bundles banner on the left (wide screens only), then a toolbar with view buttons (one per row, standard, small), sort and a Filter panel (product types, routine step, price, stock). The chosen view is remembered on the device.
- Radius: 12px controls, 18px cards and panels, full circles and pills for icons and badges.
- Shadows: `sm` for cards at rest, `md` on hover. Burgundy-tinted, low opacity. Cards and panels are white with a shadow, not an outline.

## Components (M1)

- **Button:** primary, secondary, tertiary, destructive. Sizes 40, 48, 56px. Minimum 44px tap target on mobile.
- **Header:** sticky, 64px mobile and 80px desktop. As the screen narrows, links move from the bar into the menu one at a time (`nav-fit.ts`). The menu button sits on the right and opens a full-screen dialog with Escape-to-close, focus moved in and back out, and scroll lock.
- **Mobile tab bar:** Home, Search, Wishlist, Cart. Respects the device's bottom safe area.
- **Footer:** burgundy with blush text, with the logo, tagline, social icons and three link columns.

## Motion

Limited to transitions in M1 (colour, shadow, 200ms). GSAP sequences (hero entrance, reveals) are added in M8. Everything respects `prefers-reduced-motion`.

## Accessibility

- Visible focus ring (2px burgundy) on every interactive element.
- Skip link is the first focusable item.
- Icon-only controls have `aria-label`.
- Mobile dialog traps no focus yet (single-page dialog with Escape); to be hardened in M8.
