# DevCard — GitHub Developer Profile & Activity Explorer

DevCard is a fast, responsive web application built with **React**, **TypeScript**, **Tailwind CSS**, and **pnpm** that fetches real-time developer data from the public GitHub REST API—including profile stats, language breakdown, an interactive 3D/2D contribution skyline with year-wise filtering, and top starred repositories.

---

## Features

- **Live Developer Search & Autocomplete**: Command-style search bar (`⌘K` / `Ctrl+K`) with debounced live GitHub username suggestions, keyboard navigation (`↑`/`↓`/`↵`/`ESC`), and quick-pick developer suggestions.
- **Developer Profile Card**: Displays avatar, name, `@handle`, join year, bio, company, location, website, and rolling `NumberFlow` stats (`Followers`, `Following`, `Public Repos`, `Recent Stars`).
- **Interactive Contribution Skyline (3D & 2D)**:
  - **3D Isometric Skyline** and **2D Heatmap** view switcher with scroll-triggered wave animations and a **Replay** button.
  - **Year-Wise Filtering** (`Last year`, `2026`, `2025`, ... down to the developer's join year) with animated `total`, `busiest day`, `longest streak`, and `current streak` metrics.
  - Floating tooltip above hovered or arrow-key-selected days.
- **Language Breakdown**: Interactive SVG donut chart, hoverable legend, and stacked percentage bar across source (non-fork) repositories.
- **Top Repositories**: Displays the developer's top 6 repositories sorted by star count with primary language, stars, forks, and last-updated date.
- **Light & Dark Theme Switcher**: Sticky navbar with an animated pill toggle persisted in `localStorage`.
- **Loading & Error States**: Shimmer loading skeletons matching the layout, plus friendly messages for `404` unknown users, `403`/`429` API rate limits (with reset time), and network errors.
- **Security Hardened**: Zero API tokens committed, strict GitHub username validation, `http:`/`https:` URL sanitization on external links, `rel="noopener noreferrer"`, and a production Content Security Policy (CSP).

---

## Tech Stack

- **Package Manager**: `pnpm`
- **Framework**: React 19, TypeScript, Vite 8
- **Styling & Motion**: Tailwind CSS v4, Framer Motion, `@number-flow/react`, `lucide-react`
- **Testing & Linting**: Vitest, `oxlint`

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v20+ recommended)
- [pnpm](https://pnpm.io/) (`npm install -g pnpm`)

### Install & Run

```bash
# 1. Install dependencies
pnpm install

# 2. Start the development server
pnpm dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`) in your browser.

### Available Scripts

| Command | Description |
| :--- | :--- |
| `pnpm dev` | Start the Vite development server |
| `pnpm test` | Run Vitest unit tests (`src/services/github.test.ts`) |
| `pnpm lint` | Run `oxlint` static analysis |
| `pnpm build` | Type-check (`tsc -b`) and build production bundle to `dist/` |
| `pnpm preview` | Preview the production build locally |

---

## Project Structure

```text
├── public/
│   └── logo.png
├── src/
│   ├── components/
│   │   ├── ui/                  # Card, Badge, Button, SpotlightCard primitives
│   │   ├── BlurText.tsx         # Hero title blur-reveal animation
│   │   ├── ContributionGraph.tsx# 3D/2D contribution skyline & year filter
│   │   ├── DevCardSkeleton.tsx  # Shimmer loading skeleton
│   │   ├── ErrorState.tsx       # 404, rate-limit, and network error states
│   │   ├── LanguageChart.tsx    # Interactive SVG donut chart & legend
│   │   ├── Navbar.tsx           # Sticky navbar with pill theme switcher
│   │   ├── ProfileCard.tsx      # Developer profile & NumberFlow stats
│   │   ├── RepoList.tsx         # Top repositories grid
│   │   └── SearchBar.tsx        # Debounced GitHub user autocomplete bar
│   ├── lib/
│   │   └── utils.ts             # Class merging & external URL sanitization
│   ├── services/
│   │   ├── github.ts            # GitHub REST API & contribution fetchers
│   │   └── github.test.ts       # Vitest unit tests
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── index.html
├── package.json
├── vercel.json
└── vite.config.ts               # Vite + Tailwind + production CSP plugin
```

---

## Deployment

DevCard builds to a static `dist/` folder with no backend or environment variables required.

### Vercel

A [vercel.json](vercel.json) file is included with `pnpm build`, `dist` output, SPA rewrites, and security headers:

```bash
pnpm build
vercel --prod
```

### Netlify / Cloudflare Pages

- **Build command**: `pnpm build`
- **Output directory**: `dist`

---

## API & Rate Limit Notes

- Uses the public unauthenticated GitHub REST API (`https://api.github.com`), which allows up to **60 requests/hour per IP** (and **10 requests/minute** for `/search/users`).
- Contribution calendar data is fetched from the public `github-contributions-api.jogruber.de` endpoint.
- If the rate limit is reached, DevCard displays the exact reset time from GitHub's `X-RateLimit-Reset` header.
