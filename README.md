<div align="center">

# ✦ Saql · صَقْل

**Turn any idea into a professional prompt — through smart questions**

Bilingual (Arabic / English) · Every field · Built on prompt engineering principles

</div>

---

## What is Saql?

Most people don't know how to write a good prompt. Saql fixes that.

You type your idea — even a vague one like *"write about marketing"* — and Saql asks
you a few smart, domain-aware questions, then crafts a polished, professional prompt
for you. It even explains **why** the prompt is written the way it is, so you learn
prompt engineering while you use it.

## Features

- **Interactive Builder** — idea → smart questions → professional prompt
- **Ready template** — a copy-and-paste meta-prompt in Arabic and English
- **Improve more** — rewrite any prompt into a stronger version
- **How it works** — a plain-language explanation of the techniques used
- **Save** — keep your prompts locally between sessions
- **Fully bilingual** — auto-detects the visitor's language, with an AR/EN toggle and RTL/LTR support
- **Every domain** — programming, marketing, writing, education, design, business, research, and more

## Tech stack

A deliberately simple, deployable architecture:

- **Frontend:** a single self-contained `index.html` (vanilla HTML / CSS / JS — no build step)
- **Backend:** one serverless function (`api/generate.js`) that proxies requests to the
  Anthropic API and **keeps the API key hidden** on the server
- **Storage:** the browser's `localStorage` (no database required for the MVP)
- **Hosting:** Vercel (zero-config)

## Project structure

```
saql/
├── index.html          # the full app (design + logic)
├── api/
│   └── generate.js     # serverless proxy — hides the API key
├── package.json        # Node environment config
└── README.md
```

## Deployment

Deploying takes about 20 minutes and requires **no coding**:

1. **Get an API key** from [console.anthropic.com](https://console.anthropic.com) and add some credit.
2. **Upload these files** to a GitHub repository.
3. **Import the repo** into [Vercel](https://vercel.com), add an environment variable
   `ANTHROPIC_API_KEY` with your key, and click **Deploy**.

Your site goes live on a `.vercel.app` URL within a minute. Any future edit on GitHub
redeploys automatically.

## Configuration

- **Model:** set in `api/generate.js` (the `model` line). Default is `claude-sonnet-4-5`.
  - Lower cost / faster → `claude-haiku-4-5`
  - Highest quality → `claude-sonnet-5`
- Monitor usage and set a monthly spend limit from the **Billing** page in the Anthropic Console.

## Roadmap

- [ ] Rate limiting & origin protection for `/api/generate`
- [ ] User accounts + cloud sync (e.g. Supabase)
- [ ] Freemium plans & subscriptions (Stripe / Paddle)
- [ ] Analytics & SEO
- [ ] Privacy Policy & Terms pages

## Security note

For a fast launch, the `/api/generate` endpoint is open. This is fine for testing and an
initial release, but **add rate limiting and an origin check before scaling** so no one
can drain your API credit from outside.

---

<div align="center">

Made with ✦ for everyone who wants to prompt like a pro.

</div>
