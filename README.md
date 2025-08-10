SmartResumeAI — Vercel-ready deployment package
==============================================

Included:
- public/index.html
- public/app.js
- public/styles.css
- api/generate.js      -> serverless function calling OpenAI to produce resume & cover letter
- api/download-pdf.js -> serverless function that generates server-side PDF (PDFKit)
- package.json
- .env.example
- vercel.json

Quick start (local):
1. Install Vercel CLI: `npm i -g vercel`
2. Copy `.env.example` to `.env` and set OPENAI_API_KEY
3. Run locally: `vercel dev`
4. Deploy: `vercel` (follow prompts)

Notes:
- This package uses serverless functions. No Express server is needed.
- Rate-limiting implemented as a simple in-memory check — consider a persistent store (Redis) for production.
- Add your AdSense script into public/index.html after obtaining approval.
- Do NOT commit your real OPENAI_API_KEY to a public repo.
