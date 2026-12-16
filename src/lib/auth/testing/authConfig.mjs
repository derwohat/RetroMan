// Stand-in for lib/auth/config.ts in proxy.test.mjs: the same lazy shape,
// NextAuth(async (req) => config), because that shape is what changes what
// auth(fn) returns. No providers and no database; the session comes from a
// cookie the test encodes itself.
import NextAuth from "next-auth";

export const TEST_SECRET = "proxy-test-secret-0123456789abcdef0123456789";
export const TEST_IDLE_SECONDS = 1800;

export const { auth } = NextAuth(async () => ({
  secret: TEST_SECRET,
  trustHost: true,
  // The real config decides this per request (isSecureConnection); without it
  // next-auth assumes https when x-forwarded-proto is missing and looks for the
  // __Secure- cookie. The test speaks plain http.
  useSecureCookies: false,
  providers: [],
  session: { strategy: "jwt", maxAge: TEST_IDLE_SECONDS },
  callbacks: {
    // The real session callback copies role and flags onto session.user;
    // admit() in proxy.ts reads them from there.
    session: ({ session, token }) => ({
      ...session,
      user: { ...session.user, role: token.role, mfaPending: token.mfaPending, mustChangePassword: token.mustChangePassword },
    }),
  },
}));
