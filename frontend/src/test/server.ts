// The fake API for the app's tests (MSW): it answers the requests the app really sends, at the network, so the
// tests go through http.ts as the app does. Each test adds the answers it needs with server.use(...)
import { setupServer } from 'msw/node';

export const server = setupServer();
