import { fetchJudgeMe } from "../_lib/judgeme.js";
import {
  collectVideoExternalIds,
  isPublicReview,
  toPublicReview,
  videoSource,
} from "../_lib/judgemeReviews.js";

const MAX_REVIEWS = 3;
const MIN_RATING = 4;
const MIN_BODY_LENGTH = 40;

function productIdOf(review) {
  const id = String(review.product_external_id ?? "");
  return /^[1-9]\d*$/.test(id) ? id : null;
}

/** The newest review video whose review we can identify, or null. */
async function findVideo(reviews) {
  for (const review of reviews.filter((item) => item.hasVideo && item.productId)) {
    // Judge.me does not say which review a video belongs to, so only use unambiguous ones.
    const sameProduct = reviews.filter((item) => item.hasVideo && item.productId === review.productId);
    if (sameProduct.length > 1) continue;

    const widget = await fetchJudgeMe("/widgets/product_review", {
      external_id: review.productId,
      page: 1,
      per_page: 100,
      json_request: true,
    }).catch(() => null);
    const [id] = collectVideoExternalIds(widget);
    if (id) return { ...videoSource(id), reviewId: review.id };
  }
  return null;
}

/** Published reviews across the whole shop, for the homepage. */
export default async function handler(req, res) {
  if (req.method && req.method !== "GET") {
    res.status(405).json({ error: "Method not allowed." });
    return;
  }

  try {
    const result = await fetchJudgeMe("/reviews", { published: true, page: 1, per_page: 100 });
    const reviews = (Array.isArray(result?.reviews) ? result.reviews : [])
      .filter(isPublicReview)
      .map((review) => ({ ...toPublicReview(review), productId: productIdOf(review) }))
      .filter((review) => review.rating >= MIN_RATING && review.body.trim().length >= MIN_BODY_LENGTH)
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

    const video = await findVideo(reviews);
    const featured = [
      ...reviews.filter((review) => review.id === video?.reviewId),
      ...reviews.filter((review) => review.id !== video?.reviewId),
    ].slice(0, MAX_REVIEWS);

    res.setHeader("Content-Type", "application/json");
    res.setHeader("Cache-Control", "public, max-age=300, s-maxage=3600");
    res.status(200).json({ reviews: featured, video });
  } catch (error) {
    res.status(502).json({
      error: error instanceof Error ? error.message : "Unable to load reviews.",
    });
  }
}
