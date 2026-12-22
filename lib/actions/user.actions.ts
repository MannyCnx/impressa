"use server";

import { auth } from "@clerk/nextjs/server";

import { creditFee } from "@/constants";
import User from "../database/models/user.model";
import { connectToDatabase } from "../database/mongoose";
import { handleError } from "../utils";

// SPEND CREDITS for one transformation.
// The signed-in user is taken from the session, never from the browser, and
// the fee is fixed on the server, so a visitor can't change either.
export async function spendCredits() {
  try {
    const { userId } = await auth();

    if (!userId) throw new Error("Not signed in");

    await connectToDatabase();

    const fee = Math.abs(creditFee);

    const updatedUser = await User.findOneAndUpdate(
      { clerkId: userId, creditBalance: { $gte: fee } },
      { $inc: { creditBalance: -fee } },
      { new: true },
    );

    if (!updatedUser) throw new Error("Not enough credits");

    return updatedUser.creditBalance as number;
  } catch (error) {
    handleError(error);
  }
}
