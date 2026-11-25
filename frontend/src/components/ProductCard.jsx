import { ShoppingBag, Star } from "lucide-react";

export default function ProductCard({ product, onAddToCart }) {
  return (
    <article className="product-card">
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
