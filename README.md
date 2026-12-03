# Debating Society of HSTU

Official web platform for the Debating Society of HSTU built with Next.js 15 App Router, React 19, TypeScript, Tailwind CSS, and Cloud Firestore.

## Content caching

Public pages and the search index (`/api/search-index`) are pre-rendered and cached on the server (`revalidate = 86400`). Firestore is read only on the server during initial rendering or cache revalidation—never per public visitor in the browser.

A 24-hour (`86400`s) background revalidation acts as a daily safety-net refresh. To publish Firestore edits immediately, call `/api/revalidate` with `REVALIDATE_SECRET`:

```bash
curl -X POST https://your-domain.com/api/revalidate \
  -H "Content-Type: application/json" \
  -H "x-revalidate-secret: $REVALIDATE_SECRET" \
  -d '{"tags":["blogs","events"]}'
```

Omit the body (or `"tags"`) to flush all cached content (`content`). Supported optional tags: `content`, `blogs`, `events`, `leadership`, `notices`, `magazines`, `resources`, `partners`, `faqs`, `galleries`, `footer`, `static-pages`, `location`. You can also call `GET /api/revalidate?tags=blogs` with the `x-revalidate-secret` (or `Authorization: Bearer`) header.
