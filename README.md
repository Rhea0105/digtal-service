# Cake-Killing Party · 数字服务导论 小组作业

🕯 **Live site:** https://rhea0105.github.io/digtal-service/Groupwork/

One good cake, split six ways. Cake-Killing Party is a Chengdu cake-sharing service:
open a cake list, claim one of the six seats, meet at the café, and cut the cake open together.

## Pages

| Page | File | What's on it |
| --- | --- | --- |
| Home | `Groupwork/index.html` | Hero, this week's popular lists, how it works, past gatherings |
| Order Square | `Groupwork/orders.html` | All six Chengdu cake lists, detail drawer, seat sign-up form |
| About & Contact | `Groupwork/about-contact.html` | Story, stats, FAQs, partner cafés, contact form |

> The repository root `index.html` redirects to `Groupwork/`, so the plain project URL
> https://rhea0105.github.io/digtal-service/ lands on the same site.
> The older version of the site is kept at `index-old.html` / `page2.html` / `page3.html`.

## Structure

```
Groupwork/
├── index.html          # Home
├── orders.html         # Order Square
├── about-contact.html  # About & Contact
├── style.css           # Design tokens + all layout
├── main.js             # List rendering, detail drawer, sign-up flow, toasts
└── assets/img/         # 13 images (hero, 8 cakes, café, past gatherings)
```

## Run locally

Open `Groupwork/index.html` in a browser. Nothing is built or compiled — plain HTML, CSS and
vanilla JavaScript.

- Fonts load from a web font mirror, so an offline machine falls back to system serif/sans.
- Sign-ups are stored in `localStorage` only; there is no backend.

## Design

- Palette: pink `#E86A8A`, apricot `#F3D9C6`, cocoa `#4A2C2A`, cream `#FFF8F0`, paper `#FFFDFA`, ink `#241F1C`
- Type: Fraunces (display) + Inter (UI)
- Chengdu only: Yulin, Jianshe Road, Chunxi Road, Taikoo Li