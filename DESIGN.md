# Design system

Direction: **Routine-first.** The store's organising idea is the five-step routine (Cleanse, Tone, Treat, Moisturise, Protect). Shoppers see products as steps they can complete, not as an endless grid.

Look: white and warm off-white, near-black buttons, crimson accents, square corners, large studio product shots on light grey. The layout follows a reference the owner chose; name, copy and images are our own.

## Colour

| Token         | Hex                    | Role                                 |
| ------------- | ---------------------- | ------------------------------------ |
| primary       | #A8262F                | links, accents, homepage strip       |
| primary-hover | #861C24                | hover and pressed primary            |
| ink           | #1C1A19                | headings, body text, primary buttons |
| accent        | #F2B441                | badges (always with ink text)        |
| petal         | #F6E9E5                | hover fills, image placeholders      |
| surface       | #FAF7F2                | hero and alternating sections        |
| muted         | #5F5955                | secondary text                       |
| line          | #857D78                | control borders (non-text)           |
| divider       | #E8E3DC                | hairlines                            |
| success       | #1F6B4A                | confirmations                        |
| danger        | #B3261E, hover #8F1D17 | errors, destructive actions          |

Every text pairing is at least 4.5:1 (WCAG AA).

## Type

- Display and headings: **Fraunces** 500 and 600, with 600 italic for the hero accent (self-hosted, `@fontsource`).
- Body and UI: **Hanken Grotesk** (400, 500, 600, 700).
- Fluid scale (desktop to mobile): display 56 to 36px, H1 40 to 30px, H2 32 to 24px, H3 24 to 20px, body 16px, line-height 1.6.
- Prices use tabular figures when they're added.

## Space, shape, elevation

- 4px base scale. Section padding 64px on mobile, 96px on desktop. Container max 1280px; 1760px for the header, footer and homepage.
- Radius: 2px controls and cards, full circles for step numbers.
- Shadows: `sm` for cards at rest, `md` on hover. Ink-tinted, low opacity.

## Components (M1)

- **Button:** primary, secondary, tertiary, destructive. Sizes 40, 48, 56px. Minimum 44px tap target on mobile.
- **Header:** sticky, 64px mobile and 80px desktop. Desktop nav inline; mobile opens a full-screen dialog with Escape-to-close, focus moved in and back out, and scroll lock.
- **Mobile tab bar:** Home, Search, Wishlist, Cart. Respects the device's bottom safe area.
- **Footer:** three link columns plus brand line.

## Motion

Limited to transitions in M1 (colour, shadow, 200ms). GSAP sequences (hero entrance, reveals) are added in M8. Everything respects `prefers-reduced-motion`.

## Accessibility

- Visible focus ring (2px crimson) on every interactive element.
- Skip link is the first focusable item.
- Icon-only controls have `aria-label`.
- Mobile dialog traps no focus yet (single-page dialog with Escape); to be hardened in M8.
