/* eslint-disable camelcase */
import { NextResponse } from "next/server";
import Stripe from "stripe";

import { createTransaction } from "@/lib/data/transaction";

export async function POST(request: Request) {
  const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const sig = request.headers.get("stripe-signature");

  if (!endpointSecret || !process.env.STRIPE_SECRET_KEY) {
    console.error("Stripe environment variables are not set");
    return new Response("Server misconfigured", { status: 500 });
  }

  if (!sig) {
    return new Response("Missing signature", { status: 400 });
  }

  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  const body = await request.text();

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(body, sig, endpointSecret);
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const { id, amount_total, metadata, payment_status } = event.data.object;

    // Only credit sessions that were actually paid.
    if (payment_status !== "paid") {
      return new Response("", { status: 200 });
    }

    await createTransaction({
      stripeId: id,
      amount: amount_total ? amount_total / 100 : 0,
      plan: metadata?.plan || "",
      credits: Number(metadata?.credits) || 0,
      buyerId: metadata?.buyerId || "",
      createdAt: new Date(),
    });

    return NextResponse.json({ message: "OK" });
  }

  return new Response("", { status: 200 });
}
