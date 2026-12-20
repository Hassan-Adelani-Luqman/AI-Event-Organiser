# Spott

Find and host events in Rwanda. People browse by city or interest and register in seconds, with or without an account. Organizers draft events with AI, check people in at the door, and keep attendees updated by email.

Built with Next.js 16, Convex, Clerk and TypeScript.

## Features

**For attendees**
- Browse events by city (Kigali, Musanze, Rubavu, Huye and every district) or category, and search by title
- A "For You" row based on the interests you pick (optional onboarding)
- Register as a guest with just a name and email, or with an account
- Tickets by email: a QR code image, a link to the ticket page and a calendar invite, plus a reminder the day before and notices if the event changes or is cancelled
- Ticket pages that work from the emailed link, and "Find my tickets" to get the links again
- Guest tickets join your account when you sign up with the same verified email
- Prices in RWF and times in Kigali time, wherever you are
- Light and dark themes

**For organizers**
- Start an event before signing in (the draft is saved in the browser)
- Draft the title, description and category with AI (Gemini)
- Cover photos from Unsplash, credited to the photographer
- In-person or online events; online meeting links are only shown to the organizer and registered attendees
- Warnings when an event clashes with Umuganda, Kwibuka commemoration week or a public holiday
- Edit an event, or cancel it (attendees are told); events nobody registered for can be deleted
- A dashboard with registrations, check-ins and expected door takings, plus CSV export
- A check-in scanner that reads tickets one after another, with manual entry for codes that won't scan

**Under the hood**
- Event and Explore pages are rendered on the server, with link previews for WhatsApp, X and LinkedIn, a sitemap and robots.txt
- Server-side validation and rate limits on every action that needs them
- UI text in a message catalog (`messages/en.json`), ready for more languages
- Unit tests (Vitest + convex-test) and end-to-end tests (Playwright, including accessibility checks)

## Tech stack

| | |
| --- | --- |
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Backend & database | Convex |
| Auth | Clerk |
| Styling | Tailwind CSS 4, shadcn/ui |
| AI | Google Gemini (REST API) |
| Email | Brevo |
| Images | Unsplash |
| i18n | next-intl |
| Testing | Vitest, convex-test, Playwright, axe |

## Getting started

### Prerequisites

- Node.js 24 and npm
- Accounts for [Convex](https://convex.dev), [Clerk](https://clerk.com), [Google AI Studio](https://aistudio.google.com) (Gemini), [Unsplash](https://unsplash.com/developers) and, for sending email, [Brevo](https://www.brevo.com)

### 1. Install

```bash
npm install
cp .env.example .env.local
```

### 2. Clerk

1. Create an application and copy the publishable and secret keys into `.env.local`.
2. Go to **JWT Templates → New template → Convex**. Keep the name **`convex`**. It must include the `email_verified` claim (the Convex preset does), which is how guest tickets are matched to accounts.
3. Note the template's **Issuer** URL for the next step.

### 3. Convex

```bash
npx convex dev
```

This creates a deployment, writes `CONVEX_DEPLOYMENT` and `NEXT_PUBLIC_CONVEX_URL` to `.env.local`, and pushes the functions. Then set the server-side variables:

```bash
npx convex env set CLERK_JWT_ISSUER_DOMAIN https://<your-instance>.clerk.accounts.dev
npx convex env set GEMINI_API_KEY <key>
npx convex env set UNSPLASH_ACCESS_KEY <access key>
npx convex env set SITE_URL http://localhost:3000
# To send email (otherwise emails are logged in the Convex dashboard):
npx convex env set BREVO_API_KEY <key>
npx convex env set EMAIL_FROM "Spott <tickets@your-domain>"
```

Optionally load sample events in Rwanda:

```bash
npx convex run seed:run
```

### 4. Run

```bash
npx convex dev   # in one terminal
npm run dev      # in another
```

Open [http://localhost:3000](http://localhost:3000).

## Environment variables

**Next.js** (`.env.local`)

| Variable | Purpose |
| --- | --- |
| `CONVEX_DEPLOYMENT`, `NEXT_PUBLIC_CONVEX_URL` | The Convex deployment (written by `npx convex dev`) |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | Clerk keys |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL`, `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | `/sign-in`, `/sign-up` |
| `NEXT_PUBLIC_SITE_URL` | The site's public address, for link previews and the sitemap |

**Convex** (`npx convex env set`)

| Variable | Purpose |
| --- | --- |
| `CLERK_JWT_ISSUER_DOMAIN` | Issuer of the Clerk `convex` JWT template |
| `GEMINI_API_KEY` | AI event drafts |
| `GEMINI_MODEL` | Optional; defaults to `gemini-flash-latest` |
| `UNSPLASH_ACCESS_KEY` | Cover photo search |
| `BREVO_API_KEY` | Sending email; without it emails are logged instead |
| `EMAIL_FROM` | Sender, e.g. `Spott <tickets@your-domain>` (must be verified in Brevo) |
| `SITE_URL` | The site's public address, for links in emails |

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the Next.js dev server |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript for the app and the Convex functions |
| `npm test` | Unit tests (Vitest + convex-test, no services needed) |
| `npm run test:e2e` | End-to-end tests (Playwright) |
| `npx convex run seed:run` / `seed:clear` | Load sample events / empty every table (development only) |

The end-to-end tests build and start the app on port 3200 and use your Convex deployment and Clerk **development** keys. They create test users with `+clerk_test` emails in the Clerk development instance. CI runs lint, typecheck, unit tests and a build on every push.

## Project structure

```
app/                  Routes (App Router)
  (public)/           Explore, event pages, search, tickets, legal pages
  (main)/             Create event, My Events (dashboard), My Tickets
components/           Shared components (ui/ is shadcn/ui)
convex/               Backend: schema, queries, mutations, actions
  lib/                Shared logic: validation, locations, region, email
e2e/                  Playwright tests
hooks/, lib/          Client hooks and helpers (formatting, calendar, CSV)
i18n/, messages/      next-intl setup and the English message catalog
```

## Rwanda specifics

- **Region**: country, currency (RWF), time zone (Africa/Kigali) and phone prefix live in `convex/lib/region.ts`. Provinces, districts and cities are in `convex/lib/locations.ts`.
- **Calendar**: `lib/rwanda-calendar.ts` warns about Umuganda, Kwibuka and fixed public holidays. Holidays whose dates move each year (Good Friday, Eid) aren't covered.
- **Payments**: paid events are paid at the door; Spott doesn't take payments yet.
- **Data protection**: Rwanda's Law No. 058/2021 requires registering with the National Cyber Security Authority (NCSA) and authorisation to store personal data outside Rwanda (Convex, Clerk, Brevo and Gemini do). The privacy and terms pages are drafts that need legal review.

## Adding a language

UI text lives in `messages/en.json`, with typed keys. To add Kinyarwanda, add `messages/rw.json` and choose the locale in `i18n/request.ts` (for example from a cookie). Category, city and holiday names are in the data files above.

## Deployment

1. `npx convex deploy`, then set the Convex environment variables on the production deployment.
2. Deploy the Next.js app (for example on Vercel) with the variables from `.env.example`, using the production Convex URL.
3. In Clerk's production instance, create the `convex` JWT template and add your domain.
4. In Brevo, verify your sender address (ideally your domain) and set `EMAIL_FROM`.

## License

[MIT](LICENSE)
