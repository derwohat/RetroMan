import "next-auth";

declare module "next-auth" {
  interface User {
    username: string;
    role: string;
    mustChangePassword: boolean;
    mfaEnabled: boolean;
    mfaPending?: boolean;
    /** True when this sign-in is for an account its owner had deleted, inside the 30-day period. */
    restoredFromDeletion?: boolean;
    /** Epoch millis; the jwt callback drops tokens whose stamp is stale. */
    passwordChangedAt: number;
  }
  interface Session {
    user: {
      id: string;
      username: string;
      email: string;
      name: string;
      role: string;
      mustChangePassword: boolean;
      mfaEnabled: boolean;
      mfaPending?: boolean;
      /** True for a session that took an owner's deletion back; the app shows one notice. */
      restoredFromDeletion?: boolean;
      /** Per-sign-in id the MFA proof is bound to; absent on tokens from before it existed. */
      sid?: string;
    };
  }
  interface JWT {
    /** Per-sign-in id the MFA proof is bound to. */
    sid?: string;
    id: string;
    username: string;
    role: string;
    mustChangePassword: boolean;
    mfaEnabled: boolean;
    mfaPending?: boolean;
    restoredFromDeletion?: boolean;
    passwordChangedAt: number;
  }
}
