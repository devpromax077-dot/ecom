# Design system

Direction: **Routine-first.** The store's organising idea is the five-step routine (Cleanse, Tone, Treat, Moisturise, Protect). Shoppers see products as steps they can complete, not as an endless grid.

Refuses the category default: no cream-and-terracotta palette, no serif-italic hero, no gradients or glass, no identical icon-card rows.

## Colour

| Token         | Hex                    | Role                                   |
| ------------- | ---------------------- | -------------------------------------- |
| primary       | #7A1E48                | buttons, links, brand mark             |
| primary-hover | #63173B                | hover and pressed primary              |
| ink           | #24131D                | headings and body text                 |
| accent        | #F2B441                | ratings, offers (always with ink text) |
| petal         | #F7E1E8                | step numbers, hover fills              |
| surface       | #FBF5F7                | alternating section backgrounds        |
| muted         | #6A5662                | secondary text (6.7:1 on white)        |
| line          | #8C7883                | control borders (non-text, 4.1:1)      |
| divider       | #EADDE2                | hairlines                              |
| success       | #1F6B4A                | confirmations                          |
| danger        | #B3261E, hover #8F1D17 | errors, destructive actions            |

Every text pairing is at least 4.5:1 (WCAG AA). Body text on white is 17.7:1.

## Type

- Display and headings: **Young Serif** (self-hosted, `@fontsource`).
- Body and UI: **Hanken Grotesk** (400, 500, 600, 700).
- Fluid scale (desktop to mobile): display 56 to 36px, H1 40 to 30px, H2 32 to 24px, H3 24 to 20px, body 16px, line-height 1.6.
- Prices use tabular figures when they're added.

## Space, shape, elevation

- 4px base scale. Section padding 64px on mobile, 96px on desktop. Container max 1280px.
- Radius: 10px controls, 16px cards, full circles for step numbers.
- Shadows: `sm` for cards at rest, `md` on hover. Plum-tinted, low opacity.

## Components (M1)

- **Button:** primary, secondary, tertiary, destructive. Sizes 40, 48, 56px. Minimum 44px tap target on mobile.
- **Header:** sticky, 64px mobile and 80px desktop. Desktop nav inline; mobile opens a full-screen dialog with Escape-to-close, focus moved in and back out, and scroll lock.
- **Mobile tab bar:** Home, Search, Wishlist, Cart. Respects the device's bottom safe area.
- **Footer:** three link columns plus brand line.

## Motion

Limited to transitions in M1 (colour, shadow, 200ms). GSAP sequences (hero entrance, reveals) are added in M8. Everything respects `prefers-reduced-motion`.

## Accessibility

- Visible focus ring (2px plum) on every interactive element.
- Skip link is the first focusable item.
- Icon-only controls have `aria-label`.
- Mobile dialog traps no focus yet (single-page dialog with Escape); to be hardened in M8.
