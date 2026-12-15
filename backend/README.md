# BeeSafe backend

Node.js 24 and Express, run as TypeScript with no build step. How it fits with `frontend/` and `shared/`: [ARCHITECTURE.md](../ARCHITECTURE.md).

```powershell
npm ci
npm run dev
```

The API listens on http://localhost:8787/api (`PORT` changes it). `npm run check` runs tsc and the tests.
