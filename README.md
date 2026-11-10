# l

Personal playground for AI experiments. This repo is a growing collection of small projects — each one a focused attempt to learn, try ideas, and ship something tangible.

## Projects

| Project | Description |
| ------- | ----------- |
| [Chatbot](#chatbot) | Simple chat UI backed by Anthropic Claude |

More projects will land here over time.

---

### Chatbot

A minimal chat interface that sends messages to Anthropic’s API and renders replies in the browser.

- **Stack:** Next.js (App Router), React, TypeScript, Tailwind CSS, shadcn/ui, Redis
- **API:** `POST /api/chatbot` — accepts `{ content: string, idempotencyKey: string }`, returns plain-text assistant reply
- **Conversation memory:** The client generates an idempotency key per chat session. Redis stores the full message history under that key and reloads it on each request.
- **UI:** Atomic design under `src/Components` (atoms → molecules → organisms)

---

## Setup

1. Install dependencies:

```bash
pnpm install
```

2. Copy the example env file and add your keys:

```bash
cp .env.example .env
```

Set `ANTHROPIC_API_KEY` in `.env` to a key from [console.anthropic.com](https://console.anthropic.com/).  
Set `REDIS_URL` to your Redis connection string (default `redis://localhost:6379`).

3. Make sure Redis is running locally (or point `REDIS_URL` at a remote instance).

4. Start the dev server:

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command | Description |
| ------- | ----------- |
| `pnpm dev` | Start the Next.js dev server |
| `pnpm build` | Production build |
| `pnpm start` | Serve the production build |
| `pnpm lint` | Run ESLint |
| `pnpm typecheck` | Type-check with TypeScript |

## Environment variables

| Variable | Description |
| -------- | ----------- |
| `ANTHROPIC_API_KEY` | Anthropic API key used by `/api/chatbot` |
| `REDIS_URL` | Redis connection URL used to persist chatbot conversations |
