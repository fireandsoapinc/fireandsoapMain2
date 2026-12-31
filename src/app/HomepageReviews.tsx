import { useEffect, useState } from "react";
import { Play } from "lucide-react";
import { Stars } from "@/app/ProductReviews";
import {
  fetchFeaturedReviews,
  SAVED_REVIEWS,
  type FeaturedReview,
  type FeaturedReviews,
} from "@/lib/featuredReviews";
import type { ShopifyProduct } from "@/lib/shopify";

function ReviewCredit({
  review,
  products,
  onViewProduct,
}: {
  review: FeaturedReview;
  products: ShopifyProduct[];
  onViewProduct: (productId: string) => void;
}) {
  const product = products.find((item) => item.shopifyProductId === review.productId);

  return (
    <div className="mt-auto pt-6 border-t border-border">
      <p className="text-xs tracking-[0.2em] uppercase text-muted-foreground">
        {review.reviewerName}
        {review.verified && " · Verified buyer"}
      </p>
      {product && (
        <button
          type="button"
          onClick={() => onViewProduct(product.id)}
          className="mt-2 text-left text-sm text-muted-foreground underline underline-offset-4 decoration-foreground/30 hover:text-foreground transition-colors"
        >
          {product.name}
        </button>
      )}
    </div>
  );
}

function VideoReview({ video, reviewerName }: { video: NonNullable<FeaturedReviews["video"]>; reviewerName: string }) {
  const [playing, setPlaying] = useState(false);

  return (
    <div className="relative mx-auto aspect-[9/16] w-full max-w-[20rem] overflow-hidden border border-border bg-card">
      {playing ? (
        <iframe
          src={`${video.url}${video.url.includes("?") ? "&" : "?"}autoplay=true`}
          title={`Video review from ${reviewerName}`}
          allow="accelerometer; autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
          className="absolute inset-0 h-full w-full border-0 bg-black"
        />
      ) : (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          aria-label={`Play video review from ${reviewerName}`}
          className="group absolute inset-0 h-full w-full"
        >
          {video.thumbnailUrl && (
            <img
              src={video.thumbnailUrl}
              alt=""
              loading="lazy"
              onError={(event) => {
                event.currentTarget.style.display = "none";
              }}
              className="h-full w-full object-cover"
            />
          )}
          <span className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-black/60 text-white transition-transform group-hover:scale-105">
              <Play size={24} fill="currentColor" strokeWidth={0} className="ml-1" />
            </span>
          </span>
        </button>
      )}
    </div>
  );
}

/** Homepage customer quotes, pulled from Judge.me, led by a video review when there is one. */
export function HomepageReviews({
  displayFont,
  products,
  onViewProduct,
}: {
  displayFont: string;
  products: ShopifyProduct[];
  onViewProduct: (productId: string) => void;
}) {
  const [{ reviews, video }, setFeatured] = useState<FeaturedReviews>(SAVED_REVIEWS);

  useEffect(() => {
    const controller = new AbortController();
    fetchFeaturedReviews(controller.signal)
      .then((live) => {
        if (live.reviews.length > 0) setFeatured(live);
      })
      .catch(() => {
        // Keep the saved reviews.
      });
    return () => controller.abort();
  }, []);

  const videoReview = video ? reviews.find((review) => review.id === video.reviewId) : undefined;
  const quotes = reviews.filter((review) => review !== videoReview);

  return (
    <div className="mx-auto max-w-6xl space-y-16 md:space-y-20">
      {video && videoReview && (
        <div className="grid items-center gap-10 md:grid-cols-2 md:gap-16">
          <VideoReview key={video.url} video={video} reviewerName={videoReview.reviewerName} />
          <div className="flex flex-col gap-6">
            <Stars rating={videoReview.rating} />
            <p style={{ fontFamily: displayFont }} className="text-2xl md:text-3xl font-light text-foreground leading-relaxed">
              "{videoReview.body}"
            </p>
            <ReviewCredit review={videoReview} products={products} onViewProduct={onViewProduct} />
          </div>
        </div>
      )}
      {quotes.length > 0 && (
        <div className={`grid gap-12 md:gap-16 ${quotes.length >= 3 ? "md:grid-cols-3" : quotes.length === 2 ? "md:grid-cols-2" : ""}`}>
          {quotes.map((review) => (
            <div key={review.id} className="flex h-full flex-col gap-6">
              <Stars rating={review.rating} />
              <p style={{ fontFamily: displayFont }} className="text-xl font-light text-foreground leading-relaxed">
                "{review.body}"
              </p>
              <ReviewCredit review={review} products={products} onViewProduct={onViewProduct} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
