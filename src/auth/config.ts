import type { NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { connectDB } from "@/lib/db/connect";
import { User } from "@/models/User";
import { checkRateLimit } from "@/lib/security/rateLimit";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const providers: NextAuthConfig["providers"] = [
  Credentials({
    name: "Email & Password",
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Password", type: "password" },
    },
    async authorize(credentials) {
      const parsed = loginSchema.safeParse(credentials);
      if (!parsed.success) return null;

      const normalizedEmail = parsed.data.email.trim().toLowerCase();

      const rate = await checkRateLimit(`login:${normalizedEmail}`, 10, 15 * 60 * 1000);
      if (!rate.allowed) {
        throw new Error("TOO_MANY_REQUESTS");
      }

      await connectDB();
      const user = await User.findOne({ email: normalizedEmail }).select(
        "+passwordHash"
      );

      if (!user || !user.passwordHash) {
        return null;
      }

      const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
      if (!valid) {
        return null;
      }

      return {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        image: user.image || undefined,
        tokenVersion: user.tokenVersion,
      };
    },
  }),
];

if (process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET) {
  providers.push(
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
    })
  );
}

export const authConfig: NextAuthConfig = {
  providers,
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === "google" && user.email) {
        await connectDB();
        const normalizedEmail = user.email.trim().toLowerCase();
        let dbUser = await User.findOne({ email: normalizedEmail });
        if (!dbUser) {
          dbUser = await User.create({
            name: user.name || normalizedEmail.split("@")[0],
            email: normalizedEmail,
            image: user.image || "",
            emailVerified: new Date(),
            provider: "google",
          });
        }
        user.id = dbUser._id.toString();
        (user as { tokenVersion?: number }).tokenVersion = dbUser.tokenVersion;
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        token.sub = user.id;
        token.tokenVersion =
          (user as { tokenVersion?: number }).tokenVersion ?? 0;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.sub) {
        session.user.id = token.sub;
        (session.user as { tokenVersion?: number }).tokenVersion =
          (token.tokenVersion as number) ?? 0;
      }
      return session;
    },
  },
};
