import type { JudgeMeReview } from "@/lib/judgeme";

export type FeaturedReview = Pick<JudgeMeReview, "id" | "rating" | "body" | "reviewerName" | "verified"> & {
  /** Numeric Shopify product ID, or null when Judge.me does not give one. */
  productId: string | null;
};

export type FeaturedReviews = {
  reviews: FeaturedReview[];
  video: {
    url: string;
    thumbnailUrl: string | null;
    /** Direct MP4 files, best first. Missing when the host only offers its own player. */
    files?: string[];
    reviewId: string;
  } | null;
};

/** Real Judge.me reviews (copied 2026-12-30), shown until the live ones load or if Judge.me is down. */
export const SAVED_REVIEWS: FeaturedReviews = {
  reviews: [
    {
      id: "1450680456",
      rating: 5,
      body: "The packaging alone set the tone. The box walks you through a grounding ritual before you even open it. The candle is beautifully made, and lighting it while doing the breathwork felt like a real reset. You can feel the intention in it. 🕯️ (Received as a gift.)",
      reviewerName: "Angel Jessica",
      verified: false,
      productId: "15388247523527",
    },
    {
      id: "1353355647",
      rating: 5,
      body: "Good candle with a strong scent. I got this along with the seashell soap and both smell great. The fragrance is noticeable without needing much, and it seems like a solid quality candle. Overall really happy with the purchase and would recommend it.",
      reviewerName: "P",
      verified: false,
      productId: "8739404382407",
    },
    {
      id: "1353355389",
      rating: 5,
      body: "Really nice soap and has a strong scent to it. I got this along with the Sanctum candle and both have a good fragrance. The soap has a nice look to it and seems well made. Definitely happy with the purchase and would get it again.",
      reviewerName: "P",
      verified: false,
      productId: "8739404316871",
    },
  ],
  video: {
    url: "https://iframe.mediadelivery.net/embed/748386/6b8efc9b-98aa-461a-b5ab-3cbcf29294b0?preload=false",
    thumbnailUrl: "https://review-videos.judgeme.com/6b8efc9b-98aa-461a-b5ab-3cbcf29294b0/thumbnail.jpg",
    files: [
      "https://review-videos.judgeme.com/6b8efc9b-98aa-461a-b5ab-3cbcf29294b0/play_720p.mp4",
      "https://review-videos.judgeme.com/6b8efc9b-98aa-461a-b5ab-3cbcf29294b0/play_480p.mp4",
      "https://review-videos.judgeme.com/6b8efc9b-98aa-461a-b5ab-3cbcf29294b0/play_360p.mp4",
    ],
    reviewId: "1450680456",
  },
};

export async function fetchFeaturedReviews(signal?: AbortSignal): Promise<FeaturedReviews> {
  const response = await fetch("/api/judgeme/featured", { signal });
  const data = await response.json().catch(() => null);
  if (!response.ok || !Array.isArray(data?.reviews)) {
    throw new Error(data?.error || "Unable to load reviews.");
  }
  return data as FeaturedReviews;
}
