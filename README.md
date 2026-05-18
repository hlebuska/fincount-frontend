# Fincount Frontend

This frontend is the user-facing dashboard for the Fincount finance assistant. It connects to the backend services to let a user upload statement files, inspect processed transactions, review analytics, manage categories, and chat with the advisor agent.

## Features

- File upload flow for ingestion jobs
- Transaction browsing
- Category management views
- Insights pages backed by computed stats and signals
- Advisor chat UI with rendered markdown and structured visual blocks
- Embedded charts for advisor responses

## Stack

- React 19
- TypeScript
- Vite
- React Router
- Recharts
- Tailwind CSS

## Backend Dependencies

The frontend expects these services to be available locally by default:

- Main API: `http://localhost:3000`
- Advisor agent: `http://localhost:3003`

These are configurable through Vite environment variables.

## Environment Variables

- `VITE_API_BASE_URL`
- `VITE_ADVISOR_BASE_URL`

Example:

```env
VITE_API_BASE_URL=http://localhost:3000
VITE_ADVISOR_BASE_URL=http://localhost:3003
```

## Install

```bash
npm install
```

## Run Locally

```bash
npm run dev
```

The app will start on the default Vite dev server port unless overridden.

## Build

```bash
npm run build
```

## Lint

```bash
npm run lint
```

## Application Areas

- `src/pages/file-upload.tsx`
  Upload files and monitor ingestion progress.
- `src/pages/transactions.tsx`
  View processed transactions.
- `src/pages/categories.tsx`
  Manage categories and categorization outcomes.
- `src/pages/insights.tsx`
  View analytical summaries and signals.
- `src/App.tsx`
  Main shell plus advisor chat experience.

## Service Integrations

- `src/services/files.ts`
  Talks to the main API for file ingestion endpoints.
- `src/services/transactions.ts`
  Loads transaction data.
- `src/services/categories.ts`
  Loads and updates categories.
- `src/services/analysis.ts`
  Loads stats and signals for insight views.
- `src/services/advisor.ts`
  Loads conversations, messages, and advisor responses.

## Advisor UI Notes

The advisor panel supports more than plain text:

- Markdown answers
- Transaction highlight cards
- Bar and line charts returned by the advisor agent

That allows the backend to return structured answer blocks instead of only free-form prose.

## Typical Local Workflow

1. Start the backend services from `../fincount`.
2. Start this frontend with `npm run dev`.
3. Upload a sample financial file.
4. Wait for ingestion and analysis to complete.
5. Open the advisor panel and ask questions about spending, income, merchants, or category trends.

## Current Limitations

- The UI assumes the backend demo flow and does not implement authentication.
- Error handling is present, but the frontend relies on the backend for most state transitions and validation.
- The advisor experience depends on the advisor agent and its upstream model configuration being available.

## Related Backend Repo Area

The backend services live in the sibling directory `../fincount`.
