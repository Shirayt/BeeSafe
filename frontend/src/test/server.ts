// The fake API for the app's tests (MSW): it answers the requests the app really sends, at the network, so the
// tests go through http.ts as the app does. Each test adds the answers it needs with server.use(...)
import { setupServer } from 'msw/node';
import { http, HttpResponse } from 'msw';

export const server = setupServer(
  http.get('/api/teacher/classes', () => HttpResponse.json({ classes: [], readyUnits: [] })),
  http.get('/api/teacher/classes/:classId/progress', () => HttpResponse.json({ units: [] })),
  http.get('/api/teacher/classes/:classId/lessons/availability', () =>
    HttpResponse.json({ aiAvailable: false, units: [] }),
  ),
);
