/* eslint-disable camelcase */
import { clerkClient } from "@clerk/nextjs/server";
import { verifyWebhook, type WebhookEvent } from "@clerk/nextjs/webhooks";
import { NextResponse, type NextRequest } from "next/server";

import { createUser, deleteUser, updateUser } from "@/lib/data/user";

export async function POST(req: NextRequest) {
  // Clerk Dashboard -> Webhooks -> this endpoint -> Signing Secret
  const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET;

  if (!WEBHOOK_SECRET) {
    console.error("WEBHOOK_SECRET is not set");
    return new Response("Server misconfigured", { status: 500 });
  }

  let evt: WebhookEvent;

  try {
    // Checks the Svix signature on the raw body Clerk signed.
    evt = await verifyWebhook(req, { signingSecret: WEBHOOK_SECRET });
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }

  const eventType = evt.type;

  // CREATE
  if (eventType === "user.created") {
    const { id, email_addresses, image_url, first_name, last_name, username } =
      evt.data;

    const user = {
      clerkId: id,
      email: email_addresses[0].email_address,
      username: username!,
      firstName: first_name!,
      lastName: last_name!,
      photo: image_url,
    };

    const newUser = await createUser(user);

    if (newUser) {
      const client = await clerkClient();
      await client.users.updateUserMetadata(id, {
        publicMetadata: {
          userId: newUser._id,
        },
      });
    }

    return NextResponse.json({ message: "OK" });
  }

  // UPDATE
  if (eventType === "user.updated") {
    const { id, image_url, first_name, last_name, username } = evt.data;

    await updateUser(id, {
      firstName: first_name!,
      lastName: last_name!,
      username: username!,
      photo: image_url,
    });

    return NextResponse.json({ message: "OK" });
  }

  // DELETE
  if (eventType === "user.deleted") {
    const { id } = evt.data;

    if (id) await deleteUser(id);

    return NextResponse.json({ message: "OK" });
  }

  return new Response("", { status: 200 });
}
