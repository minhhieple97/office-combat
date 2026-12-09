export interface ITurnstileVerifier {
  verify(token?: string, ip?: string): Promise<boolean>;
}
