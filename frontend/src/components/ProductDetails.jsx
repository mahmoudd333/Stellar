import { useState } from "react";
import {
  ArrowLeft,
  Minus,
  Plus,
  ShoppingBag,
  Star,
  Check,
  X,
} from "lucide-react";

export default function ProductDetails({
  product,
  relatedProducts,
  onBack,
  onAddToCart,
  onOpenProduct,
}) {
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  const stock = Number(product.stock) || 0;
  const outOfStock = stock < 1;

  const handleAdd = async () => {
    try {
      await onAddToCart(product, quantity);
      setAdded(true);
      setTimeout(() => setAdded(false), 2200);
    } catch {
      setAdded(false);
    }
  };

  return (
    <div className="product-page">
      <button className="product-back-button" onClick={onBack}>
        <ArrowLeft size={17} />
        Back to shopping
      </button>

      <div className="product-detail-layout">
        <div className="product-detail-image">
          <img src={product.image} alt={product.name} />
          {product.badge && (
            <span className="product-badge">{product.badge}</span>
          )}
        </div>

        <div className="product-detail-content">
          <span className="section-label">{product.category}</span>

          <h1>{product.name}</h1>

          <div className="product-detail-rating">
            <Star size={17} fill="currentColor" />
            <strong>{Number(product.rating || 0).toFixed(1)}</strong>
            <span>Customer rating</span>
          </div>

          <div className="product-detail-price">
            <strong>${Number(product.price).toFixed(2)}</strong>
            {product.oldPrice && (
              <del>${Number(product.oldPrice).toFixed(2)}</del>
            )}
          </div>

          <p className="product-detail-description">
            {product.description ||
              "Explore this product and discover more from Stellar."}
          </p>

          <div className={`product-stock ${outOfStock ? "out" : ""}`}>
            <span className="stock-dot" />
            {outOfStock
              ? "Currently out of stock"
              : stock <= 5
                ? `Only ${stock} left in stock`
                : "In stock and ready to ship"}
          </div>

          <div className="product-detail-divider" />

          <div className="product-purchase-row">
            <div className="detail-quantity">
              <button
                onClick={() => setQuantity((current) => Math.max(1, current - 1))}
                disabled={quantity <= 1}
                aria-label="Decrease quantity"
              >
                <Minus size={15} />
              </button>

              <span>{quantity}</span>

              <button
                onClick={() =>
                  setQuantity((current) =>
                    Math.min(stock, 99, current + 1)
                  )
                }
                disabled={quantity >= stock || quantity >= 99}
                aria-label="Increase quantity"
              >
                <Plus size={15} />
              </button>
            </div>

            <button
              className={`product-add-button ${added ? "added" : ""}`}
              onClick={handleAdd}
              disabled={outOfStock}
            >
              {added ? <Check size={18} /> : <ShoppingBag size={18} />}
              {added ? "Added to bag" : "Add to bag"}
            </button>
          </div>

          <div className="product-detail-benefits">
            <div>
              <Check size={16} />
              <span>Secure checkout</span>
            </div>
            <div>
              <Check size={16} />
              <span>Quality products</span>
            </div>
            <div>
              <Check size={16} />
              <span>Customer support</span>
            </div>
          </div>

          <div className="product-detail-divider" />

          <div className="product-information">
            <h3>Product information</h3>
            <div>
              <span>Category</span>
              <strong>{product.category}</strong>
            </div>
            <div>
              <span>Availability</span>
              <strong>{outOfStock ? "Out of stock" : "Available"}</strong>
            </div>
            {product.tags?.length > 0 && (
              <div>
                <span>Tags</span>
                <strong>{product.tags.join(", ")}</strong>
              </div>
            )}
          </div>
        </div>
      </div>

      {relatedProducts.length > 0 && (
        <section className="related-products">
          <div className="products-heading">
            <div>
              <span className="section-label">EXPLORE MORE</span>
              <h2>More from {product.category}</h2>
              <p>Discover other products in this category.</p>
            </div>
          </div>

          <div className="product-grid">
            {relatedProducts.map((item) => (
              <article className="related-product" key={item._id}>
                <button onClick={() => onOpenProduct(item)}>
                  <img src={item.image} alt={item.name} />
                  <span>{item.category}</span>
                  <strong>{item.name}</strong>
                  <b>${Number(item.price).toFixed(2)}</b>
                </button>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
