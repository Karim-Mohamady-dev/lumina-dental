# Lumina Dental — The Website That Builds a Smile

An original rebuild (all code written by us) of the dental clinic site shown in reel 22
of the Facebook page **"Umair Web app developer"** ("LUMINA DENTAL" + "THE WEBSITE
THAT BUILDS A SMILE", 67k views).

## Honest source note

Only the reel's **cover frame** was visible: a blue/white dental clinic site with a
"10s" timer. Facebook's login wall blocked watching the video itself, so no
frame-by-frame copy was possible. This site is therefore a **faithful interpretation
of that type of site** — a bright blue/white dental clinic with a 10-second smile
scan — built from the cover frame's visible elements (brand name, tagline, blue/white
palette, 10s timer). The seller's source code was not used or copied.

## Features (all working)

- **Treatments & prices** — Cleaning & Polish ($45), Teeth Whitening ($120), Braces
  ($1,200), Dental Implants ($900), Check-up ($25), Veneers ($350), each with a
  duration. Clicking a treatment selects it for booking.
- **10-second smile scan** — press start, a 10s countdown runs with an animated
  progress ring, then shows a demo smile score (out of 100) and a recommended
  treatment. Clearly labeled as a fun demo, **not a real diagnosis**.
- **Before/after smile slider** — draggable divider comparing a dull smile with a
  bright smile (pure CSS/SVG faces). Works with mouse, touch (pointer events) and
  keyboard arrows.
- **Booking** — treatment + 3 dentists (Dr. Layla Hassan, family; Dr. Omar Nasser,
  implants; Dr. Sara Adel, cosmetic) + date + time slots. Validation: all fields
  required, phone must have 8+ digits, date cannot be in the past. Time slots
  disable once booked for that dentist + date (in the demo). Confirmation screen
  with a booking reference (e.g. `LUM-4821`).
- **My bookings** — persisted in `localStorage`, with cancel.
- **Booking summary panel** — live summary of the selected treatment, dentist,
  date, time and total price.
- **Testimonials carousel** — auto-advances every 5s, with arrows and dots.
- **Bilingual EN/AR** — language toggle in the nav, `dir="rtl"` in Arabic,
  preference saved in `localStorage`.

## Tech

React 19 + TypeScript + Vite + Tailwind v4, `@phosphor-icons/react`. All visuals
are CSS/SVG only — no external photos or images. Demo data is labeled as demo
throughout; no real appointments are made.

## Run

```bash
npm run build   # tsc + vite
npm run dev     # local dev server
```
