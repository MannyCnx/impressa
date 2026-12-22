"use server";

import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Stripe from "stripe";

import { plans } from "@/constants";
import { connectToDatabase } from "../database/mongoose";
import User from "../database/models/user.model";

// Start a Stripe Checkout for one of the paid plans.
// The price and credits come from the plan list on the server, and the buyer
// from the session, so the browser can't change what is charged or credited.
export async function checkoutCredits(planId: number) {
  const plan = plans.find((p) => p._id === planId);

  if (!plan || plan.price <= 0) throw new Error("Unknown plan");

  const { userId } = await auth();

  if (!userId) redirect("/sign-in");

  await connectToDatabase();

  const buyer = await User.findOne({ clerkId: userId });

  if (!buyer) throw new Error("User not found");

  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

  const session = await stripe.checkout.sessions.create({
    line_items: [
      {
        price_data: {
          currency: "usd",
          unit_amount: plan.price * 100,
          product_data: {
            name: plan.name,
          },
        },
        quantity: 1,
      },
    ],
    metadata: {
      plan: plan.name,
      credits: String(plan.credits),
      buyerId: String(buyer._id),
    },
    mode: "payment",
    success_url: `${process.env.NEXT_PUBLIC_SERVER_URL}/profile?success=true`,
    cancel_url: `${process.env.NEXT_PUBLIC_SERVER_URL}/credits?canceled=true`,
  });

  redirect(session.url!);
}
