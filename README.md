# Samiora by Sam

A skincare store for Pakistan, built with Next.js (App Router), React, TypeScript, Tailwind CSS, MongoDB and Mongoose. The brand name and all sample content are placeholders.

Payments are cash on delivery only. The payment step sits behind a provider interface, so other methods can be added later.

## Stack

- Next.js 16 with Cache Components and partial prefetching
- React 19, Tailwind CSS 4, GSAP (scroll reveals and the add-to-cart feedback)
- MongoDB Atlas with Mongoose 9
- Better Auth for accounts, sessions and roles
- Zod 4 for validation shared by forms and server actions
- Vitest for unit and integration tests, Playwright for browser checks

## Set up locally

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env.local` and fill in the values. Never commit `.env.local`.
3. Seed sample data: `npm run db:seed`
4. Create the first admin account: `ADMIN_EMAIL=... ADMIN_PASSWORD=... npm run db:create-admin` (the password must be at least 8 characters). Public sign-up never creates admins.
5. Start the dev server: `npm run dev`, then open http://localhost:3000

Admin sign-in is at `/admin/sign-in`. The admin area covers products, categories, collections, orders, articles, pages and contact messages.

## Scripts

| Command                       | What it does                                                      |
| ----------------------------- | ----------------------------------------------------------------- |
| `npm run dev`                 | Development server                                                |
| `npm run build` / `npm start` | Production build and server                                       |
| `npm run lint`                | ESLint                                                            |
| `npm run typecheck`           | TypeScript without emitting files                                 |
| `npm run format:check`        | Prettier check                                                    |
| `npm run test:unit`           | Unit tests (pure rules, validation, markdown, Cloudinary signing) |
| `npm run test:integration`    | Integration tests against an in-memory MongoDB replica set        |
| `npm run db:seed`             | Sample catalogue, content and settings                            |
| `npm run db:create-admin`     | Create an admin account from `ADMIN_EMAIL` and `ADMIN_PASSWORD`   |

The integration tests download a MongoDB binary on first run. The CI workflow in `.github/workflows/ci.yml` runs every check above on each push and pull request.

## Environment variables

| Variable                                                               | Required          | Notes                                                                                                                                       |
| ---------------------------------------------------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `MONGODB_URI`                                                          | yes               | `mongodb+srv://` for Atlas. Server-only.                                                                                                    |
| `BETTER_AUTH_SECRET`                                                   | yes               | At least 32 characters. Server-only.                                                                                                        |
| `NEXT_PUBLIC_SITE_URL`                                                 | yes in production | Absolute URL of the site. Used for canonical links, the sitemap and the auth base URL.                                                      |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | production        | Image uploads go to Cloudinary when all three are set. Without them, production refuses uploads and development writes to `public/uploads`. |

Only `NEXT_PUBLIC_*` values may reach the browser. The app validates the required variables at startup.

## Security

- Content Security Policy, HSTS, `X-Frame-Options: DENY`, `nosniff`, a strict referrer policy and a restricted permissions policy, set in `next.config.ts`. The CSP allows inline scripts because Next.js needs them for its bootstrap; a nonce-based policy would require dynamic rendering of every page.
- Sign-in allows 5 attempts per 15 minutes per address, and sign-up 5 per hour. Counts are stored in the database so they hold across serverless instances.
- The contact form allows 5 messages per address per hour. A hidden honeypot field catches simple form bots.
- Admin actions check the admin role on the server every time, not only in the layout.
- Uploads are checked for size and real image content, not the browser's file name or MIME type.

## Deploying (Vercel)

1. Create a MongoDB Atlas cluster. Restrict network access to the hosting provider's addresses, and rotate any connection string that has been shared outside the team.
2. Set the environment variables above in the Vercel project. Use separate databases for preview and production.
3. Seed and create the admin against the production database before the first deploy: run `npm run db:seed` and `npm run db:create-admin` with `MONGODB_URI` pointing at it. Static pages are prerendered at build time, so the content should exist before the build runs.
4. Add a custom domain and set `NEXT_PUBLIC_SITE_URL` to it.
5. Check `/api/health`, `/sitemap.xml` and `/robots.txt` after the first deploy.

## Before launch

- Replace the placeholder brand name, logo, products and policy text. The policy pages are marked "Needs legal review" in the admin until the owner has checked them.
- Create Cloudinary keys and add them to the environment.
- Add a transactional email provider. Order emails are currently logged rather than sent. Contact messages are stored and shown in the admin inbox.
