/** Shared by the product reviews and homepage reviews endpoints. */

function safeMediaUrl(value) {
  if (typeof value !== "string" || !value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

function pictureUrls(pictures) {
  if (!Array.isArray(pictures)) return [];

  return pictures.flatMap((picture) => {
    if (!picture || picture.hidden) return [];
    const urls = picture.urls ?? {};
    const source =
      safeMediaUrl(urls.original) ??
      safeMediaUrl(urls.huge) ??
      safeMediaUrl(urls.compact) ??
      safeMediaUrl(urls.small);
    return source ? [source] : [];
  });
}

export function collectVideoExternalIds(value, found = new Set()) {
  if (!value) return found;

  if (Array.isArray(value)) {
    value.forEach((item) => collectVideoExternalIds(item, found));
    return found;
  }

  if (typeof value === "object") {
    for (const [key, child] of Object.entries(value)) {
      if (key === "video_external_ids" && Array.isArray(child)) {
        child.forEach((id) => {
          if (typeof id === "string" && /^[a-zA-Z0-9-]+$/.test(id)) found.add(id);
        });
      } else {
        collectVideoExternalIds(child, found);
      }
    }
    return found;
  }

  if (typeof value === "string") {
    for (const match of value.matchAll(/video_external_ids[^[]*\[([^\]]*)\]/g)) {
      for (const idMatch of match[1].matchAll(/[a-zA-Z0-9-]{12,}/g)) found.add(idMatch[0]);
    }
  }

  return found;
}

// Judge.me hosts review videos on several services; the ID format says which.
// These addresses mirror Judge.me's own storefront widget.
const BUNNY_LIBRARY_ID = "748386";
const BUNNY_VIDEO_ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export function videoSource(id) {
  if (BUNNY_VIDEO_ID.test(id)) {
    return {
      url: `https://iframe.mediadelivery.net/embed/${BUNNY_LIBRARY_ID}/${id}?preload=false`,
      thumbnailUrl: `https://review-videos.judgeme.com/${id}/thumbnail.jpg`,
      // Best first. Bunny only makes the sizes that the upload was large enough for.
      files: [720, 480, 360].map(
        (height) => `https://review-videos.judgeme.com/${id}/play_${height}p.mp4`,
      ),
    };
  }
  if (id.length > 16) {
    return {
      url: `https://iframe.videodelivery.net/${id}`,
      thumbnailUrl: `https://cloudflarestream.com/${id}/thumbnails/thumb_5_0.jpg`,
    };
  }
  return { url: `https://player.vimeo.com/video/${id}`, thumbnailUrl: null };
}

export function numericValue(...values) {
  for (const value of values) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

export function isPublicReview(review) {
  return Boolean(review) && review.hidden !== true && review.published !== false;
}

export function toPublicReview(review) {
  return {
    id: String(review.id),
    rating: numericValue(review.rating) ?? 0,
    title: typeof review.title === "string" ? review.title : "",
    body: typeof review.body === "string" ? review.body : "",
    createdAt: typeof review.created_at === "string" ? review.created_at : "",
    reviewerName:
      typeof review.reviewer?.name === "string" && review.reviewer.name.trim()
        ? review.reviewer.name.trim()
        : "Anonymous",
    verified: review.verified === "buyer" || review.verified === true,
    pictures: pictureUrls(review.pictures),
    hasVideo: review.has_published_videos === true,
  };
}
