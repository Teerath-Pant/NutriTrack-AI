// Run: node scripts/check-gemini.js
// Asks for the key without showing it, and stores nothing.
const readline = require('node:readline');

const MODELS = ['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.5-flash-lite'];
const MEANING = {
  200: 'CHAL RAHI HAI',
  400: 'request ya key galat',
  401: 'key galat',
  403: 'key galat ya permission nahi',
  404: 'yeh model nahi mila',
  429: 'free limit khatam',
  503: 'model abhi busy hai',
};

const prompt = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
prompt.question('Gemini API key paste karke Enter dabao (dikhegi nahi): ', async (key) => {
  prompt.close();
  console.log('');
  for (const model of MODELS) {
    const started = Date.now();
    try {
      const reply = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key.trim() },
        body: JSON.stringify({ model, input: 'Say ok', store: false, generation_config: { thinking_level: 'low' } }),
        signal: AbortSignal.timeout(60_000),
      });
      const seconds = ((Date.now() - started) / 1000).toFixed(1);
      const detail = reply.ok ? '' : (await reply.json().catch(() => null))?.error?.message ?? '';
      console.log(`${model}: ${reply.status} ${MEANING[reply.status] ?? ''} (${seconds}s) ${detail}`);
    } catch (error) {
      console.log(`${model}: jawab nahi aaya (${error.message})`);
    }
  }
});
prompt._writeToOutput = () => {}; // hide what is typed or pasted
