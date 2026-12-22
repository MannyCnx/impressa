import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

const isProtectedRoute = createRouteMatcher([
  "/credits(.*)",
  "/profile(.*)",
  "/transformations(.*)",
]);

export default clerkMiddleware(
  async (auth, req) => {
    if (isProtectedRoute(req)) await auth.protect();
  },
  {
    // Clerk adds its own sources; these are the other services the app uses.
    contentSecurityPolicy: {
      directives: {
        "script-src": [
          "https://upload-widget.cloudinary.com",
          "https://widget.cloudinary.com",
          "https://js.stripe.com",
        ],
        "img-src": ["https://res.cloudinary.com", "blob:", "data:"],
        "connect-src": [
          "https://api.cloudinary.com",
          "https://res.cloudinary.com",
        ],
        "frame-src": [
          "https://upload-widget.cloudinary.com",
          "https://widget.cloudinary.com",
          "https://js.stripe.com",
        ],
        "form-action": ["'self'", "https://checkout.stripe.com"],
        "frame-ancestors": ["'none'"],
        "object-src": ["'none'"],
        "base-uri": ["'self'"],
      },
    },
  },
);

export const config = {
  matcher: [
    // Skip Next.js internals and static files
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
