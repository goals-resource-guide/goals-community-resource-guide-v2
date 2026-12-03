# GOALS Community Resource Guide

Washington State community resource directory for GOALS (Golden Opportunities and Local Support), featuring searchable listings, Resource Chat, Guided Match, 24/7 Crisis Lines, and printable referral packets.

## Chat behavior

Chat uses the list currently shown in the directory. It understands common English and Spanish requests, remembers the service when a visitor adds a county, and quotes source text for questions about hours, intake, and eligibility. “Show more” returns additional matching listings. Type **local only** to exclude broad regional and statewide results. A program name, provider phone number, or eligibility answer comes from a listing. The directory cannot confirm real-time availability.

On a Node host, an optional Gemini model can interpret unfamiliar wording as search criteria. Most searches run in the browser. The catalog supplies the contact information and program descriptions. On static hosting, or if Gemini is unavailable, local chat still works.

## Run the source locally

Use Node.js 22.12 or later. Start the development server from the project folder.

```sh
npm ci
npm run dev
```

Open **http://localhost:3000**. The following commands check and build the production app, then start it.

```sh
npm test
npm run lint
npm run build
npm start
```

Configure **GEMINI_API_KEY** only in server-side secrets or in **.env.local** to enable optional language interpretation. **GEMINI_MODEL** overrides the default model. Set **VITE_RESOURCE_CSV_URL** to configure the published CSV data source URL.
