# FreshMart BD – Frontend

A runnable FreshMart BD grocery storefront built with Next.js App Router, React, TypeScript, Tailwind CSS, and Lucide icons.

## Requirements
- Node.js 20.9 or later
- npm

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Production build

```bash
npm run build
npm run start
```

## Homepage structure

- `src/app/layout.tsx` – global document layout, Navbar, and Footer
- `src/app/page.tsx` – homepage section composition
- `src/components/layout/` – shared Navbar and Footer
- `src/components/home/` – homepage sections
- `src/app/globals.css` – global styles and shared homepage styling

The homepage currently uses sample product content and remote Unsplash images. Replace these with your real product data and assets when ready.

Other route folders are retained as starter pages; the working storefront homepage is the current focus.
