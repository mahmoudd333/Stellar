import { useState } from "react";
import { CheckCircle2, X } from "lucide-react";

export default function CheckoutModal({
  subtotal,
  order,
  loading,
  error,
  onClose,
  onSubmit,
}) {
  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    addressLine: "",
    city: "",
    postalCode: "",
  });

  const shippingFee = 5;
  const total = subtotal + shippingFee;

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    onSubmit(form);
  };

  return (
    <div className="checkout-overlay">
      <section
        className="checkout-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-title"
      >
        <button
          className="checkout-close"
          onClick={onClose}
          aria-label="Close checkout"
        >
          <X size={20} />
        </button>

        {order ? (
          <div className="order-success">
            <CheckCircle2 size={55} />
            <span className="section-label">ORDER CONFIRMED</span>
            <h2 id="checkout-title">Thank you for your order!</h2>
            <p>
              Your order has been placed successfully. You can keep
              your order number for reference.
            </p>

            <div className="order-number">
              <span>Order number</span>
              <strong>{order.orderNumber}</strong>
            </div>

            <div className="order-success-total">
              <span>Order total</span>
              <strong>${Number(order.total).toFixed(2)}</strong>
            </div>

            <p className="payment-note">
              Payment method: Cash on Delivery
            </p>

            <button className="primary-button" onClick={onClose}>
              Continue shopping
            </button>
          </div>
        ) : (
          <>
            <span className="section-label">ALMOST THERE</span>
            <h2 id="checkout-title">Checkout</h2>
            <p className="checkout-description">
              Enter your delivery details to place your order.
            </p>

            <form className="checkout-form" onSubmit={handleSubmit}>
              <label>
                Full name
                <input
                  name="fullName"
                  value={form.fullName}
                  onChange={handleChange}
                  required
                  maxLength={80}
                  autoComplete="name"
                  placeholder="Your full name"
                />
              </label>

              <label>
                Phone number
                <input
                  name="phone"
                  type="tel"
                  value={form.phone}
                  onChange={handleChange}
                  required
                  maxLength={30}
                  autoComplete="tel"
                  placeholder="Your phone number"
                />
              </label>

              <label>
                Delivery address
                <input
                  name="addressLine"
                  value={form.addressLine}
                  onChange={handleChange}
                  required
                  maxLength={200}
                  autoComplete="street-address"
                  placeholder="Street, building, apartment"
                />
              </label>

              <div className="checkout-form-row">
                <label>
                  City
                  <input
                    name="city"
                    value={form.city}
                    onChange={handleChange}
                    required
                    maxLength={80}
                    autoComplete="address-level2"
                    placeholder="City"
                  />
                </label>

                <label>
                  Postal code
                  <input
                    name="postalCode"
                    value={form.postalCode}
                    onChange={handleChange}
                    maxLength={20}
                    autoComplete="postal-code"
                    placeholder="Optional"
                  />
                </label>
              </div>

              <div className="checkout-payment">
                <span>Payment method</span>
                <strong>Cash on Delivery</strong>
                <p>Pay when your order arrives.</p>
              </div>

              <div className="checkout-totals">
                <div>
                  <span>Subtotal</span>
                  <strong>${subtotal.toFixed(2)}</strong>
                </div>
                <div>
                  <span>Shipping</span>
                  <strong>${shippingFee.toFixed(2)}</strong>
                </div>
                <div className="checkout-grand-total">
                  <span>Total</span>
                  <strong>${total.toFixed(2)}</strong>
                </div>
              </div>

              {error && (
                <p className="checkout-error" role="alert">
                  {error}
                </p>
              )}

              <button
                className="checkout-submit"
                type="submit"
                disabled={loading}
              >
                {loading ? "Placing order..." : `Place order — $${total.toFixed(2)}`}
              </button>
            </form>
          </>
        )}
      </section>
    </div>
  );
}
