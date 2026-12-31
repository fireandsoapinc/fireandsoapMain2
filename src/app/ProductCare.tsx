import type { ReactNode } from "react";
import { isBookProduct, type ShopifyProduct } from "@/lib/shopify";

type CareKind = "candle" | "soap" | "mixed" | "none";

/** Chosen by Shopify collection. Bundles and anything unfiled get both sets of instructions. */
function careKind(product: ShopifyProduct): CareKind {
  if (isBookProduct(product)) return "none";
  const collections = product.collections.map((title) => title.trim().toLowerCase());
  if (collections.includes("bundles")) return "mixed";
  if (collections.includes("candles")) return "candle";
  if (collections.includes("soaps")) return "soap";
  return "mixed";
}

function CareBlock({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 text-[10px] tracking-[0.22em] uppercase text-accent">{title}</p>
      {children}
    </div>
  );
}

export function ProductCare({ product, onViewIngredients }: { product: ShopifyProduct; onViewIngredients: () => void }) {
  const kind = careKind(product);
  if (kind === "none") return null;
  const mixed = kind === "mixed";

  return (
    <>
      <p className="mb-6 text-sm leading-relaxed text-muted-foreground">
        <button
          type="button"
          onClick={onViewIngredients}
          className="underline underline-offset-4 decoration-foreground/30 transition-colors hover:text-foreground hover:decoration-foreground"
        >
          View full ingredients
        </button>
      </p>
      <div className="space-y-4 border-t border-border pt-6 text-sm leading-relaxed text-muted-foreground">
        {kind !== "soap" && (
          <>
            <CareBlock title={mixed ? "Candle directions" : "Directions"}>
              <p>
                Trim the wick to ¼ inch before each lighting. On the first burn, let the wax melt to the edges. Burn for
                no more than 4 hours at a time, on a level, heat-resistant surface away from drafts. Let the wax cool
                before moving or relighting. Stop using the candle when ½ inch of wax remains.
              </p>
            </CareBlock>
            <CareBlock title={mixed ? "Candle safety" : "Recommended caution"}>
              <p>
                Warning: To prevent fire and serious injury, burn within sight, keep away from things that catch fire,
                and keep away from children and pets. The container gets hot while burning.
              </p>
            </CareBlock>
          </>
        )}
        {kind !== "candle" && (
          <>
            <CareBlock title={mixed ? "Soap directions" : "Directions"}>
              <p>Wet bar and skin. Work into a lather, apply to the body and rinse thoroughly.</p>
            </CareBlock>
            <CareBlock title={mixed ? "Soap caution" : "Recommended caution"}>
              <p>
                Caution: For external use only. Avoid contact with eyes. Discontinue use if irritation occurs. Keep out
                of reach of children.
              </p>
            </CareBlock>
          </>
        )}
        <p>
          Fire and Soap products are handcrafted for their aromatic and aesthetic qualities and are not intended to
          diagnose, treat, cure, or prevent any disease or medical condition. They are not a substitute for professional
          medical or mental health advice.
        </p>
      </div>
    </>
  );
}
