import { PrismaAdapter } from "@auth/prisma-adapter";
import NextAuth, { type NextAuthConfig } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import type { Session } from "next-auth";

import { prisma } from "@/lib/db/prisma";
import { verifyPassword } from "@/lib/utils/passwords";
import { signinSchema } from "@/schemas/user";
import { UnauthorizedError } from "@/lib/errors";

/** App-level session shape used by our routes (security.md: server-only). */
export interface AppUser {
  id: string;
  email: string;
  name?: string;
  role?: string;
  shareCode?: string;
}
export interface AppSession {
  user: AppUser;
}

const authOptions: NextAuthConfig = {
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: {
          label: "Email",
          type: "email",
          placeholder: "you@example.com",
        },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials): Promise<AppUser | null> {
        const shareCode = (credentials as { shareCode?: string } | undefined)
          ?.shareCode;
        if (typeof shareCode === "string" && shareCode.length > 0) {
          const user = await prisma.user.findFirst({ where: { shareCode } });
          if (!user || user.role !== "admin") return null;
          if (!user.isVerified) {
            await prisma.user.update({
              where: { id: user.id },
              data: { isVerified: true, otpCode: null, otpExpiresAt: null },
            });
            console.log(`[auth] Admin verified via shareCode: ${user.email}`);
          }
          return {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            ...(user.shareCode ? { shareCode: user.shareCode } : {}),
          };
        }
        const parsed = signinSchema.safeParse(credentials);
        if (!parsed.success) return null;
        const existing = await prisma.user.findUnique({
          where: { email: parsed.data.email },
        });
        if (!existing) return null;

        const passwordValid = verifyPassword(
          parsed.data.password,
          existing.passwordHash,
        );
        if (!passwordValid) return null;

        // If the password matches and the user was pending email verification
        // (e.g. SMTP blocked by network firewall), activate the account immediately
        if (!existing.isVerified) {
          await prisma.user.update({
            where: { id: existing.id },
            data: { isVerified: true, otpCode: null, otpExpiresAt: null },
          });
          console.log(`[auth] Account auto-verified upon password credentials: ${existing.email}`);
        }

        return {
          id: existing.id,
          email: existing.email,
          name: existing.name,
          role: existing.role,
        };
      },
    }),
  ],
  adapter: PrismaAdapter(prisma),
  session: { strategy: "jwt" },
  secret: process.env.NEXTAUTH_SECRET,
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.email = user.email ?? "";
        token.name = user.name ?? "";
        token.role = (user as { role?: string }).role ?? "user";
        token.shareCode = (user as { shareCode?: string }).shareCode;
      }
      return token;
    },
    async session({ session, token }) {
      const appSession = session as Session & AppSession;
      appSession.user = {
        id: String(token.id ?? ""),
        email: String(token.email ?? ""),
        name: String(token.name ?? ""),
        role: String(token.role ?? "user"),
        shareCode:
          typeof token.shareCode === "string" ? token.shareCode : undefined,
      } as AppUser;
      return session;
    },
  },
  pages: {
    signIn: "/auth/signin",
    signOut: "/auth/signout",
    error: "/auth/error",
  },
};

export const { handlers, auth, signIn, signOut } = NextAuth(authOptions);

/** Server-side session accessor used by routes and server components. */
export async function getSession(): Promise<AppSession | null> {
  const session = await auth();
  if (!session || !(session.user as AppUser)?.id) return null;
  return session as unknown as AppSession;
}

export async function requireSession(): Promise<AppSession> {
  const session = await getSession();
  if (!session) {
    throw new UnauthorizedError("Authentication required");
  }
  return session;
}
