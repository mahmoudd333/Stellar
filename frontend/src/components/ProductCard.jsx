import { ShoppingBag, Star } from "lucide-react";

export default function ProductCard({ product, onAddToCart, onOpen }) {
  return (
    <article className="product-card">
      <button
        className="product-card-open"
        onClick={() => onOpen(product)}
        aria-label={`View details for ${product.name}`}
      >
        <div className="product-image">
          <img src={product.image} alt={product.name} loading="lazy" />

          {product.badge && (
            <span className="product-badge">{product.badge}</span>
          )}
        </div>

        <div className="product-details">
          <span className="product-category">{product.category}</span>
          <h3>{product.name}</h3>

          <div className="product-rating">
            <Star size={14} fill="currentColor" />
            <span>{Number(product.rating || 0).toFixed(1)}</span>
          </div>

          <div className="product-price">
            <strong>${Number(product.price).toFixed(2)}</strong>
            {product.oldPrice && (
              <del>${Number(product.oldPrice).toFixed(2)}</del>
            )}
          </div>
        </div>
      </button>

      <button
        className="quick-add"
        onClick={() => onAddToCart(product)}
        aria-label={`Add ${product.name} to cart`}
        disabled={!product.stock}
      >
        <ShoppingBag size={18} />
      </button>
    </article>
  );
}
