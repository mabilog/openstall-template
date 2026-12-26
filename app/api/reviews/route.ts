import { getInbox } from "@/builder/reviews";
import { receiveReview } from "@/builder/reviews/receive";
import { ApiError } from "@/builder/storage/errors";
import builtProducts from "@/content/products.json";

/** In production the products are part of this function's own code, as in proxy.ts: it runs without the content folder. */
async function isInStore(productId: string): Promise<boolean> {
  if (process.env.NODE_ENV === "production") return builtProducts.products.some(({ id, status }) => id === productId && status === "active");
  const { catalog } = await import("@/builder/catalog");
  return (await catalog.getProduct({ id: productId })) !== null;
}

/** Open to everyone. */
export async function POST(request: Request): Promise<Response> {
  try {
    await receiveReview(request, { inbox: getInbox(), isInStore });
    return Response.json({}, { status: 201 });
  } catch (error) {
    if (error instanceof ApiError) return error.toResponse();
    console.error("A review failed:", error instanceof Error ? error.name : "unknown");
    return new ApiError("reviews-closed", "Something unexpected went wrong").toResponse();
  }
}
