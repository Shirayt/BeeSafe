/** Who checks the passwords: Supabase Auth, or a fake one in the tests */
export interface AuthProvider {
  /**
   * The provider's ID of the user with this alias and password, or null when they do not match. Throws when it
   * could not check. The provider's own session ends here: BeeSafe has sessions of its own (SessionsRepository)
   */
  verify(alias: string, password: string): Promise<string | null>;
}
