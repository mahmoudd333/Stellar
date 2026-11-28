import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";

export default function CartDrawer({
  open,
  items,
  subtotal,
  onClose,
  onUpdateQuantity,
  onRemove,
}) {
  if (!open) return null;

  return (
    <div
      className="cart-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <aside
        className="cart-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-title"
      >
        <div className="cart-header">
          <div>
            <span className="section-label">YOUR SELECTION</span>
            <h2 id="cart-title">Shopping bag</h2>
          </div>

          <button
            className="cart-close"
            onClick={onClose}
            aria-label="Close cart"
          >
            <X size={21} />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="cart-empty">
            <ShoppingBag size={38} strokeWidth={1.4} />
            <h3>Your bag is empty</h3>
            <p>Explore our collection and add something you love.</p>
            <button className="primary-button" onClick={onClose}>
              Continue shopping
            </button>
          </div>
        ) : (
          <>
            <div className="cart-items">
              {items.map((item) => (
                <article
                  className="cart-item"
                  key={item.product._id}
                >
                  <img
                    src={item.product.image}
                    alt={item.product.name}
                  />

                  <div className="cart-item-info">
                    <span>{item.product.category}</span>
                    <h3>{item.product.name}</h3>
                    <strong>
                      ${(item.product.price * item.quantity).toFixed(2)}
                    </strong>

                    <div className="cart-item-actions">
                      <div className="quantity-control">
                        <button
                          onClick={() =>
                            onUpdateQuantity(
                              item.product,
                              item.quantity - 1
                            )
                          }
                          disabled={item.quantity <= 1}
                          aria-label="Decrease quantity"
                        >
                          <Minus size={13} />
                        </button>

                        <span>{item.quantity}</span>

                        <button
                          onClick={() =>
                            onUpdateQuantity(
                              item.product,
                              item.quantity + 1
                            )
                          }
                          disabled={
                            item.quantity >= item.product.stock ||
                            item.quantity >= 99
                          }
                          aria-label="Increase quantity"
                        >
                          <Plus size={13} />
                        </button>
                      </div>

                      <button
                        className="remove-cart-item"
                        onClick={() => onRemove(item.product._id)}
                        aria-label={`Remove ${item.product.name}`}
                      >
                        <Trash2 size={15} />
                        Remove
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            <div className="cart-summary">
              <div className="cart-subtotal">
                <span>Subtotal</span>
                <strong>${subtotal.toFixed(2)}</strong>
              </div>

              <p>Shipping and taxes will be calculated at checkout.</p>

              <button
                className="cart-checkout-button"
                disabled
                title="Checkout will be available in the next phase."
              >
                Checkout — Coming soon
              </button>

              <button className="cart-continue" onClick={onClose}>
                Continue shopping
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
