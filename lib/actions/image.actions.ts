"use server";

import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { z } from "zod";

import { transformationTypes } from "@/constants";
import { connectToDatabase } from "../database/mongoose";
import Image from "../database/models/image.model";
import User from "../database/models/user.model";
import { handleError } from "../utils";

// Every action here is a public endpoint, so each one checks who is signed in
// and validates what the browser sends.

const cloudinaryUrl = z
  .string()
  .url()
  .max(2048)
  .refine(
    (url) =>
      url.startsWith(
        `https://res.cloudinary.com/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/`,
      ),
    "Images must come from this app's Cloudinary account",
  );

const imageSchema = z.object({
  title: z.string().trim().min(1).max(100),
  publicId: z.string().min(1).max(255),
  transformationType: z.enum(
    Object.keys(transformationTypes) as [string, ...string[]],
  ),
  width: z.number().int().positive().max(20000).optional(),
  height: z.number().int().positive().max(20000).optional(),
  config: z.record(z.string(), z.unknown()).nullable().optional(),
  secureURL: cloudinaryUrl,
  transformationURL: cloudinaryUrl.optional(),
  aspectRatio: z.string().max(20).optional(),
  prompt: z.string().max(200).optional(),
  color: z.string().max(50).optional(),
});

async function getSignedInUser() {
  const { userId } = await auth();

  if (!userId) throw new Error("Not signed in");

  await connectToDatabase();

  const user = await User.findOne({ clerkId: userId });

  if (!user) throw new Error("User not found");

  return user;
}

const toDocument = ({
  transformationURL,
  ...image
}: z.infer<typeof imageSchema>) => ({
  ...image,
  transformationUrl: transformationURL,
});

// ADD IMAGE
export async function addImage({ image }: AddImageParams) {
  try {
    const author = await getSignedInUser();
    const data = imageSchema.parse(image);

    const newImage = await Image.create({
      ...toDocument(data),
      author: author._id,
    });

    revalidatePath("/");

    return JSON.parse(JSON.stringify(newImage));
  } catch (error) {
    handleError(error);
  }
}

// UPDATE IMAGE (only the author can)
export async function updateImage({ image }: UpdateImageParams) {
  try {
    const author = await getSignedInUser();

    if (!isValidObjectId(image._id)) throw new Error("Image not found");

    const data = imageSchema.parse(image);

    const updatedImage = await Image.findOneAndUpdate(
      { _id: image._id, author: author._id },
      { ...toDocument(data), updatedAt: new Date() },
      { new: true },
    );

    if (!updatedImage) throw new Error("Unauthorized or image not found");

    revalidatePath(`/transformations/${updatedImage._id}`);
    revalidatePath("/");

    return JSON.parse(JSON.stringify(updatedImage));
  } catch (error) {
    handleError(error);
  }
}

// DELETE IMAGE (only the author can)
export async function deleteImage(imageId: string) {
  try {
    const author = await getSignedInUser();

    if (!isValidObjectId(imageId)) throw new Error("Image not found");

    const deleted = await Image.findOneAndDelete({
      _id: imageId,
      author: author._id,
    });

    if (!deleted) throw new Error("Unauthorized or image not found");

    revalidatePath("/");
  } catch (error) {
    handleError(error);
  }

  redirect("/");
}
