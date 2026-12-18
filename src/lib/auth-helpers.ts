import { redirect } from "next/navigation";
import mongoose from "mongoose";
import { auth } from "@/auth";
import { connectDB } from "@/lib/db/connect";
import { User, type IUser } from "@/models/User";

export async function getAuthenticatedUser(): Promise<IUser | null> {
  const session = await auth();
  if (!session?.user?.id || !mongoose.Types.ObjectId.isValid(session.user.id)) {
    return null;
  }

  await connectDB();
  const user = await User.findById(session.user.id);
  if (!user) return null;

  const sessionTokenVersion =
    (session.user as { tokenVersion?: number }).tokenVersion ?? 0;
  if (user.tokenVersion !== sessionTokenVersion) {
    return null;
  }

  return user;
}

export async function requireUser(): Promise<IUser> {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}

export async function requireApiUser(): Promise<IUser> {
  const user = await getAuthenticatedUser();
  if (!user) {
    throw new Error("UNAUTHORIZED");
  }
  return user;
}
