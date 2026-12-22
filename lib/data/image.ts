import "server-only";

import { v2 as cloudinary } from "cloudinary";

import { connectToDatabase } from "../database/mongoose";
import Image from "../database/models/image.model";
import User from "../database/models/user.model";
import { handleError } from "../utils";

// Read-only image queries for server components. Not server actions.

export const populateUser = (query: any) =>
  query.populate({
    path: "author",
    model: User,
    select: "_id firstName lastName clerkId",
  });

// Keep only plain words, so a search can't add its own Cloudinary operators
// (like "folder=" or "AND") to the search expression.
const sanitizeSearch = (searchQuery: string) =>
  searchQuery
    .replace(/[^\p{L}\p{N} _-]/gu, " ")
    .replace(/\b(AND|OR|NOT|TO)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 50);

// GET IMAGE
export async function getImageById(imageId: string) {
  try {
    await connectToDatabase();

    const image = await populateUser(Image.findById(imageId));

    if (!image) throw new Error("Image not found");

    return JSON.parse(JSON.stringify(image));
  } catch (error) {
    handleError(error);
  }
}

// GET ALL IMAGES
export async function getAllImages({
  limit = 9,
  page = 1,
  searchQuery = "",
}: {
  limit?: number;
  page: number;
  searchQuery?: string;
}) {
  try {
    await connectToDatabase();

    const safePage = Math.max(1, Math.floor(Number(page)) || 1);
    const search = sanitizeSearch(searchQuery);

    let query = {};

    if (search) {
      cloudinary.config({
        cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET,
        secure: true,
      });

      const { resources } = await cloudinary.search
        .expression(`folder=impressa AND (${search})`)
        .max_results(100)
        .execute();

      const resourceIds = resources.map((resource: any) => resource.public_id);

      query = { publicId: { $in: resourceIds } };
    }

    const skipAmount = (safePage - 1) * limit;

    const images = await populateUser(Image.find(query))
      .sort({ updatedAt: -1 })
      .skip(skipAmount)
      .limit(limit);

    const totalImages = await Image.find(query).countDocuments();
    const savedImages = await Image.find().countDocuments();

    return {
      data: JSON.parse(JSON.stringify(images)),
      totalPage: Math.ceil(totalImages / limit),
      savedImages,
    };
  } catch (error) {
    handleError(error);
  }
}

// GET IMAGES BY USER
export async function getUserImages({
  limit = 9,
  page = 1,
  userId,
}: {
  limit?: number;
  page: number;
  userId: string;
}) {
  try {
    await connectToDatabase();

    const safePage = Math.max(1, Math.floor(Number(page)) || 1);
    const skipAmount = (safePage - 1) * limit;

    const images = await populateUser(Image.find({ author: userId }))
      .sort({ updatedAt: -1 })
      .skip(skipAmount)
      .limit(limit);

    const totalImages = await Image.find({ author: userId }).countDocuments();

    return {
      data: JSON.parse(JSON.stringify(images)),
      totalPages: Math.ceil(totalImages / limit),
    };
  } catch (error) {
    handleError(error);
  }
}
