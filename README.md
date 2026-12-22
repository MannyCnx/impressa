# Impressa

An AI-powered image processing SaaS platform. Users sign in, buy credits and spend them on image transformations.

## Features

- **Image Restoration:** Restore damaged or low-quality images.
- **Recoloring:** Adjust or change the color scheme of images.
- **Object Removal:** Remove unwanted objects from images.
- **Generative Filling:** Fill in missing parts of images using AI.
- **Background Removal:** Extract subjects by removing the background.

## Tech stack

- **Framework:** Next.js 16 (App Router, server actions), React 19, TypeScript
- **Styling:** Tailwind CSS, shadcn/ui
- **Database:** MongoDB with Mongoose
- **Authentication:** Clerk
- **Image management:** Cloudinary
- **Payments:** Stripe

## Requirements

- Node.js 20.9 or newer, and npm
- Free accounts on [Clerk](https://clerk.com), [MongoDB Atlas](https://www.mongodb.com/atlas), [Cloudinary](https://cloudinary.com) and [Stripe](https://stripe.com)
- In Cloudinary, an unsigned upload preset named `impressa`, with the AI add-ons the transformations use

## Install and run locally

```bash
git clone <your-fork-url> impressa
cd impressa
npm ci
cp .env.example .env.local   # then fill in your own values
npm run dev
```

The app runs on http://localhost:3000.

## Environment variables

`.env.example` lists every variable the app needs, without values:

- Clerk: `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `NEXT_PUBLIC_CLERK_SIGN_IN_URL`, `NEXT_PUBLIC_CLERK_SIGN_UP_URL`, `WEBHOOK_SECRET`
- MongoDB: `MONGODB_URL`
- Cloudinary: `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- Stripe: `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`
- Site: `NEXT_PUBLIC_SERVER_URL`

Keep real values in `.env.local` or in your host's settings. Every `.env` file except `.env.example` is git-ignored.

## Build

```bash
npm run build
npm start
```

## Deploy to your own host

Impressa needs a host that runs Next.js on a server (server actions, webhooks and the Clerk proxy), so a static host such as GitHub Pages won't work. Vercel, Netlify, Render, Railway or any Node.js server will.

1. Import your fork into your host and add the environment variables above.
2. In Clerk, add a webhook to `https://<your-site>/api/webhooks/clerk` for `user.created`, `user.updated` and `user.deleted`. Put its signing secret in `WEBHOOK_SECRET`.
3. In Stripe, add a webhook to `https://<your-site>/api/webhooks/stripe` for `checkout.session.completed`. Put its signing secret in `STRIPE_WEBHOOK_SECRET`.
4. Set `NEXT_PUBLIC_SERVER_URL` to your site's address.

For a demo, use Stripe's test-mode keys so no real payments are taken.

## Security

- Server actions take the user from the Clerk session, never from the browser. Only an image's author can change or delete it, and prices and credits are set on the server.
- Database writes used by the webhooks live in `lib/data/`. They are marked `server-only` and aren't callable from the browser.
- The Clerk and Stripe webhooks check signatures, and Stripe payments are credited once each.
- `proxy.ts` sets a Content-Security-Policy through Clerk, and `next.config.mjs` adds other security headers.

(Original tutorial project from: https://www.jsmastery.pro/)
