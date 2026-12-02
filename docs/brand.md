# Invoicewright brand

The look borrows its playful-but-serious language from the "Aparat" web concept: a cobalt desk
covered in doodles, a paper card on top, marker highlights and luggage tags. The product is strict;
the surface is friendly.

## Logo

- **Mark:** an invoice sheet with a folded mustard corner and a mustard "passes" seal with a check,
  on a cobalt rounded square. Files: `public/logo-mark.svg`, `src/app/icon.svg` (favicon),
  React: `src/brand/logo.tsx` (`<LogoMark />`, `<Logo />`).
- **Wordmark:** "Invoice" in ink + "wright" in cobalt, Outfit ExtraBold. On cobalt, "wright" is white
  with a mustard underline (mustard text on cobalt fails contrast).
- Keep clear space of half the mark's width. Don't recolour, rotate or outline the mark.

## Colour

| Role        | Hex       | Use                                                                   |
| ----------- | --------- | --------------------------------------------------------------------- |
| Cobalt      | `#2f5bd3` | Brand, wallpaper, primary buttons, links                              |
| Cobalt deep | `#2247ad` | Pressed states, text on white tags                                    |
| Mustard     | `#e0a82e` | Highlights, labels, seal. Only with ink text, never on cobalt as text |
| Paper       | `#f3f2ee` | Page and card background                                              |
| Ink         | `#111111` | Text, outlines                                                        |

Verdict colours stay semantic (green pass, red fail) and are not brand colours.

## Type

Outfit (variable, 100–900) for everything, the same type as the BoardLoop site; ExtraBold for display, tight tracking. JetBrains Mono for amounts,
XML and rule paths.

## Components

- **Liquid glass buttons** (`.btn-glass`, `.btn-light`, `.btn-sm`): translucent cobalt or frosted
  white, specular top edge, sheen on hover, arrow chip. A web approximation of Liquid Glass; solid
  fallback under `prefers-reduced-transparency`.
- **Marker highlight** (`.mark`, `.mark-ink`, `.mark-blue`), **luggage tags** (`.tag`),
  **torn paper edges** (`.torn-edge`), **doodle wallpaper** (`.doodles-on-blue`, `.doodles-on-paper`).
- **Motion:** load-in rise, outlined wordmark rise, hand-drawn circle, scroll-driven reveals and
  tag swings, a rule-ID ticker. All of it is off under `prefers-reduced-motion`.

## Illustrations

Drawn in code with the anidoodle engine (`public/art/*.webp`), one style for the whole family,
on the paper colour. Synthetic content only.

Not legal or tax advice.
