import type { AuthProvider } from '../../src/auth/auth-provider.ts';

export class FakeAuthProvider implements AuthProvider {
  readonly users = new Map<string, { id: string; password: string }>();
  calls = 0;
  verify(alias: string, password: string) {
    this.calls++;
    const user = this.users.get(alias);
    return Promise.resolve(user?.password === password ? user.id : null);
  }
}
