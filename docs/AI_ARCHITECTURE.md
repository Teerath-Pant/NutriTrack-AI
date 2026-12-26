# AI assistant

`features/ai/` calls Gemini's Interactions API with `store: false`, so the last 10 chat messages
are sent with each request.

- `assistant.ts`: system instruction and a tool loop capped at 8 rounds.
- `tools.ts`: the only things the model can do. Arguments are validated; there is no free-form
  database access. Nutrition is calculated by the app, not the model.
- Permanent diet changes and new foods are only proposed; the Confirm button applies them.
- Adding food is idempotent per tool call. Food changes can be undone from the chat or Home.
- `gemini.ts`: key storage, timeout, one retry on server errors, voice transcription and
  nutrition-label reading. Default model `gemini-3.8-flash`, changeable in the app.

## Reliability

- Thinking level is low. On 5xx, 429 or 404 the app tries gemini-3.6-flash, then gemini-3.5-flash-lite, and skips the busy model for five minutes.
- User messages with no reply are not resent. If a later round fails after data changed, the change is reported with Undo.
