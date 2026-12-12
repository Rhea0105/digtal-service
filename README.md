# Cake-Killing Party · 数字服务导论 小组作业

**Live site:** https://rhea0105.github.io/digtal-service/Groupwork/

One good cake, split six ways. Cake-Killing Party is a Chengdu cake-sharing service:
browse this week's cake lists, check the seats, price per head, venue and allergens,
and meet at the café to cut the cake open together.

## Pages

| Page | File | What's on it |
| --- | --- | --- |
| Home | `Groupwork/index.html` | Hero, this week's popular lists, how it works, neighbourhood schedule |
| Order Square | `Groupwork/orders.html` | Cake-card grid, expandable card details, summary `<table>`, past-gathering gallery |
| About & Contact | `Groupwork/about-contact.html` | Story, stats, rules, FAQs, allergens note, email contact cards |

## Structure

```
Groupwork/
├── index.html          # Home
├── orders.html         # Order Square (cards + summary table + details panels)
├── about-contact.html  # About, rules, FAQs and contact
├── style.css           # Design tokens + all layout and table styles
└── assets/img/         # Hero, café, six cakes and three past-gathering photos
```

## Run locally

Open `Groupwork/index.html` in a browser. Nothing is built or compiled — plain HTML and CSS,
with no JavaScript.

- Fonts load from a web font mirror, so an offline machine falls back to system serif/sans.
- There is no backend and no saved sign-up data; the site is a browse-only prototype.

## Design

- Palette: pink `#E86A8A`, apricot `#F3D9C6`, cocoa `#4A2C2A`, cream `#FFF8F0`, paper `#FFFDFA`, ink `#241F1C`
- Type: Fraunces (display) + Inter (UI)
- Chengdu only: Yulin, Jianshe Road, Chunxi Road, Taikoo Li

## Changes from the plan

The original website plan included booking, sign-up and partnership forms, a city switcher
and a weekly subscribe form. For this prototype the following changes were made on purpose:

1. **Removed all sign-up / booking submission.** The seat sign-up modal, the "open a cake list"
   form, the cancel-seat action and the `localStorage` sign-up storage were removed. The Order
   Square only browses lists; users check seats and price on the card or its expanded details.
2. **Removed the region / city selector.** No city dropdown, city switcher or city filter was
   built. Neighbourhood names (Yulin, Jianshe Road, Chunxi Road, Taikoo Li) appear as static
   information only; all lists are presented as Chengdu lists.
3. **Replaced enquiry and subscribe forms with email contact.** The partnership enquiry form
   and the weekly-schedule subscribe form were removed. The About & Contact page gives the
   contact email (`hello@cakekillingparty.com`) and opening hours instead.
4. **Added a summary `<table>`.** The Order Square includes a semantic table that compares whole-cake
   price, per-head price, cut-off time and takeaway rule for the six lists, alongside the card grid.
5. **Removed JavaScript.** The earlier detail drawer, copy-link button, toast message, seat-count
   script and image fade-in were all replaced with native HTML/CSS: each card uses a `<details>`
   panel for its details, counts are written as static text, and the page runs without any script.

The repository root (`index.html`, `page2.html`, `page3.html` and their images) holds an earlier
practice page and is not part of this assignment; the submitted site is the `Groupwork/` folder.
