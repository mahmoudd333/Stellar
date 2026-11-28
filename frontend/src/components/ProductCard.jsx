import { useEffect, useRef } from "react";
import { ShoppingBag, Star } from "lucide-react";

export default function ProductCard({ product, onAddToCart, onView }) {
  const cardRef = useRef(null);
  const hasTrackedView = useRef(false);

  useEffect(() => {
    const element = cardRef.current;

    if (!element || !onView || hasTrackedView.current) {
      return;
    }

    if (!("IntersectionObserver" in window)) {
      hasTrackedView.current = true;
      onView(product);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];

        if (entry.isIntersecting && !hasTrackedView.current) {
          hasTrackedView.current = true;
          onView(product);
          observer.disconnect();
        }
      },
      {
        threshold: 0.5,
      }
    );

    observer.observe(element);

    return () => observer.disconnect();
  }, [product, onView]);

  return (
    <article className="product-card" ref={cardRef}>
      <div className="product-image">
        <img src={product.image} alt={product.name} loading="lazy" />

        {product.badge && (
          <span className="product-badge">{product.badge}</span>
        )}

        <button
          className="quick-add"
          onClick={() => onAddToCart(product)}
          aria-label={`Add ${product.name} to cart`}
        >
          <ShoppingBag size={18} />
        </button>
      </div>

      <div className="product-details">
        <span className="product-category">{product.category}</span>
        <h3>{product.name}</h3>

        <div className="product-rating">
          <Star size={14} fill="currentColor" />
          <span>{product.rating}</span>
        </div>

        <div className="product-price">
          <strong>${product.price.toFixed(2)}</strong>
          {product.oldPrice && (
            <del>${product.oldPrice.toFixed(2)}</del>
          )}
        </div>
      </div>
    </article>
  );
}
