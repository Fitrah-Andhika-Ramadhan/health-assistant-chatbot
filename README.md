# Health Assistant

MVP web chatbot for general health information, built with Next.js and designed for Dify Cloud.

Current Dify setup: the `AI Chatbot` Chatflow has the `health-assistant-foundation` knowledge base connected through a Knowledge Retrieval node. Its `result` is mapped to the LLM Context, and the system prompt includes Dify's Context token. The Chatflow is published, and its app key is stored only in the server-side `.env.local` file.

## Run locally

1. Install Node.js 20 or newer, then run `npm install`.
2. The current Dify workspace already has [`sources/health-assistant-foundation.md`](sources/health-assistant-foundation.md) uploaded and indexed in its knowledge base. It summarizes initial public health topics and links to Kemenkes, WHO, and CDC sources. Review it and add current source documents for the topics the assistant needs to cover; wait until indexing finishes. Website sync in Dify may require a separately configured Jina Reader or Firecrawl provider.
3. The current `AI Chatbot` Chatflow already has a **Knowledge Retrieval** node connected to the knowledge base, with its `result` mapped to LLM Context and the Context token inserted into the system prompt. Keep the Indonesian health safety instructions from `DIFY_PROMPT.md`; configure answers to say when the knowledge base has no relevant information and never invent citations. Repeat these steps if you create a fresh app or Dify workspace.
4. For a fresh Dify app, review the flow and **publish** it. API access requires a published version. The current `AI Chatbot` Chatflow is already published.
5. For a fresh Dify app, open **Titik Akses / API Access** and create an **app API key**. Do not use a knowledge-base key. The current app key is already configured locally; keep it private.
6. For a fresh local setup, put the key in the server-only `.env.local` file:

   ```dotenv
   DIFY_BASE_URL=https://api.dify.ai/v1
   DIFY_APP_KEY=app-your-key-here
   ```

   For self-hosted Dify, use that instance's API base URL. Never add the key to `NEXT_PUBLIC_*`, frontend code, Git, or chat messages.
7. Restart `npm run dev` after saving `.env.local`, then open `http://localhost:3000` and send a non-urgent, non-clinical test question. The server route calls Dify's `chat-messages` endpoint and returns source metadata when retrieval provides it.

The API key is read only by the server route and is never sent to the browser. `.env.local` is git-ignored. The Dify app's instructions are prepared in `DIFY_PROMPT.md`; review the knowledge base before relying on health answers. The chat API uses Dify's blocking `chat-messages` endpoint and returns retrieved document metadata when Dify provides it.

## Included in this MVP

- Responsive Indonesian chat experience with follow-up conversation context.
- Server-side Dify API proxy, input size validation, timeout and error fallback.
- Source cards built only from Dify retrieval metadata.
- Basic urgent-care and diagnosis, prescription, and dosage guardrails before the model call.
- Privacy reminders and clear educational-use notice.

The guardrail phrase matching is intentionally small and should be expanded and clinically reviewed before a public rollout. Add a privacy policy, rate limiting, monitoring, and an evaluated safety test set before opening this to the public. Dify conversation storage, provider processing locations, retention, and operating costs should be reviewed for the deployment.
