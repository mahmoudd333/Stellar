import { useCallback, useEffect, useMemo, useState } from "react";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import CategorySection from "./components/CategorySection";
import ProductCard from "./components/ProductCard";
import AuthModal from "./components/AuthModal";
import CartDrawer from "./components/CartDrawer";
import { categories } from "./data/products";
import CheckoutModal from "./components/CheckoutModal";
import { trackBehaviorEvent } from "./services/behaviorTracking";
import ProductDetails from "./components/ProductDetails";
import RecommendationsSection from "./components/RecommendationsSection";
import AdminDashboard from "./components/AdminDashboard";
import {
  getProducts,
  getProductById,
  getCurrentUser,
  logoutUser,
  getCart,
  addCartItem,
  updateCartItem,
  removeCartItem,
  mergeGuestCart,
  createOrder,
  searchProductsSemantically,
} from "./services/api";
import {
  getGuestCart,
  saveGuestCart,
  clearGuestCart,
  addGuestCartItem,
  updateGuestCartItem,
  removeGuestCartItem,
} from "./services/cartStorage";
import "./App.css";

function App() {
  const [searchQuery, setSearchQuery] = useState("");
  const [submittedSearchQuery, setSubmittedSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [showAuthModal, setShowAuthModal] = useState(false);

  const [cartItems, setCartItems] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartLoading, setCartLoading] = useState(false);
  const [cartError, setCartError] = useState("");
  const [guestProducts, setGuestProducts] = useState([]);

  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [orderConfirmation, setOrderConfirmation] = useState(null);

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [productDetailsLoading, setProductDetailsLoading] = useState(false);
  const [productDetailsError, setProductDetailsError] = useState("");

  const [recommendationRefreshKey, setRecommendationRefreshKey] = useState(0);

  const [showAdminDashboard, setShowAdminDashboard] = useState(false);

  const cartCount = useMemo(
    () => cartItems.reduce((total, item) => total + item.quantity, 0),
    [cartItems]
  );

  const cartSubtotal = useMemo(
    () =>
      cartItems.reduce(
        (total, item) => total + item.product.price * item.quantity,
        0
      ),
    [cartItems]
  );
  const handleTopPicksClick = () => {
    if (!user) {
    setShowAuthModal(true);
    return;
  }

    setSelectedProduct(null);

    setTimeout(() => {
    document.getElementById("top-picks")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }, 50);
};

useEffect(() => {
  const controller = new AbortController();

  const fetchProducts = async () => {
    try {
      setLoading(true);
      setError("");

      if (submittedSearchQuery.trim()) {
        const result = await searchProductsSemantically({
          query: submittedSearchQuery,
          category: activeCategory,
          limit: 50,
          signal: controller.signal,
        });

        setProducts(result.products);
      } else {
        const data = await getProducts({
          category: activeCategory,
          signal: controller.signal,
        });

        setProducts(data);
      }
    } catch (err) {
      if (err.name !== "AbortError") {
        setError(err.message || "Unable to load products.");
      }
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  };

  fetchProducts();

  return () => controller.abort();
}, [submittedSearchQuery, activeCategory, reloadKey]);

  useEffect(() => {
    let isMounted = true;

    const restoreSession = async () => {
      try {
        const currentUser = await getCurrentUser();

        if (!isMounted) return;

        setUser(currentUser);

        if (currentUser) {
          const cart = await getCart();

          if (isMounted) {
            setCartItems(cart.items);
          }
        } else {
          const guestItems = getGuestCart();

          if (guestItems.length > 0) {
            const allProducts = await getProducts({});
            const productMap = new Map(
              allProducts.map((product) => [product._id, product])
            );

            const restoredItems = guestItems
              .map((item) => ({
                product: productMap.get(item.productId),
                quantity: item.quantity,
              }))
              .filter((item) => item.product);

            if (isMounted) {
              setCartItems(restoredItems);
              saveGuestCart(
                restoredItems.map((item) => ({
                  productId: item.product._id,
                  quantity: item.quantity,
                }))
              );
            }
          }
        }
      } catch (err) {
        console.error("Unable to restore session or cart:", err);
      } finally {
        if (isMounted) setAuthLoading(false);
      }
    };

    restoreSession();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (user || authLoading) return;

    const loadGuestProducts = async () => {
      try {
        const allProducts = await getProducts({});
        setGuestProducts(allProducts);
      } catch (err) {
        console.error("Unable to load guest cart products:", err);
      }
    };

    loadGuestProducts();
  }, [user, authLoading]);

  const handleSearchSubmit = useCallback((query) => {
  const trimmedQuery = query.trim();

  setSubmittedSearchQuery(trimmedQuery);

  if (trimmedQuery) {
    trackBehaviorEvent({
      eventType: "search",
      searchQuery: trimmedQuery,
    });
  }
}, []);
  
    const handleOpenProduct = async (product) => {
  setSelectedProduct(null);
  setProductDetailsError("");
  setProductDetailsLoading(true);

  window.scrollTo({ top: 0, behavior: "smooth" });

  try {
    const detailedProduct = await getProductById(product._id);

    setSelectedProduct(detailedProduct);

    await trackBehaviorEvent({
      eventType: "product_view",
      productId: detailedProduct._id,
    });
    setRecommendationRefreshKey((current) => current + 1);
  } catch (error) {
    setProductDetailsError(
      error.message || "Unable to load product details."
    );
  } finally {
    setProductDetailsLoading(false);
  }
};

  const handleAddToCart = async (product, quantity = 1) => {
    setCartError("");

    try {
      if (user) {
        setCartLoading(true);
        const cart = await addCartItem(product._id, quantity);
        setCartItems(cart.items);
      } else {
        addGuestCartItem(product, quantity);
        const guestCart = getGuestCart();

        const updatedItems = guestCart
          .map((item) => ({
            product: product._id === item.productId
              ? product
              : guestProducts.find(
                  (entry) => entry._id === item.productId
                ) || products.find(
                  (entry) => entry._id === item.productId
                ),
            quantity: item.quantity,
          }))
          .filter((item) => item.product);

        setCartItems(updatedItems);
      }

      await trackBehaviorEvent({
      eventType: "add_to_cart",
      productId: product._id,
    });
    setRecommendationRefreshKey((current) => current + 1);
      setCartOpen(true);
    } catch (err) {
      setCartError(err.message || "Unable to add this product.");
    } finally {
      setCartLoading(false);
    }
  };

  const handleUpdateQuantity = async (product, quantity) => {
    setCartError("");

    try {
      if (quantity < 1) return;

      if (user) {
        const cart = await updateCartItem(product._id, quantity);
        setCartItems(cart.items);
      } else {
        updateGuestCartItem(product, quantity);
        setCartItems((currentItems) =>
          currentItems.map((item) =>
            item.product._id === product._id
              ? { ...item, quantity }
              : item
          )
        );
      }
    } catch (err) {
      setCartError(err.message || "Unable to update the quantity.");
    }
  };

  const handleRemoveFromCart = async (productId) => {
    setCartError("");

    try {
      if (user) {
        const cart = await removeCartItem(productId);
        setCartItems(cart.items);
      } else {
        removeGuestCartItem(productId);
        setCartItems((currentItems) =>
          currentItems.filter(
            (item) => item.product._id !== productId
          )
        );
      }
    } catch (err) {
      setCartError(err.message || "Unable to remove this product.");
    }
  };

  const handleAuthenticated = async (authenticatedUser) => {
    try {
      const guestItems = getGuestCart();

      let cart;

      if (guestItems.length > 0) {
        cart = await mergeGuestCart(guestItems);
        clearGuestCart();
      } else {
        cart = await getCart();
      }

      setCartItems(cart.items);
      setUser(authenticatedUser);
      setShowAuthModal(false);
    } catch (err) {
      setCartError(
        err.message || "Signed in, but we could not load your cart."
      );
      setUser(authenticatedUser);
      setShowAuthModal(false);

      try {
        const cart = await getCart();
        setCartItems(cart.items);
        clearGuestCart();
      } catch (cartErr) {
        console.error("Unable to load account cart:", cartErr);
      }
    }
  };

  const handleLogout = async () => {
    try {
      await logoutUser();
      setUser(null);
      setCartItems([]);
      clearGuestCart();
      setCartOpen(false);
      setShowAdminDashboard(false);
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };
  const handleCheckoutClick = () => {
  if (!user) {
    setCartOpen(false);
    setShowAuthModal(true);
    return;
  }

  if (cartItems.length === 0) {
    setCartError("Your cart is empty.");
    return;
  }

  setCartError("");
  setCheckoutError("");
  setCartOpen(false);
  setCheckoutOpen(true);
};

const handlePlaceOrder = async (shippingAddress) => {
  setCheckoutLoading(true);
  setCheckoutError("");

  try {
    const order = await createOrder({
      shippingAddress,
      paymentMethod: "cash_on_delivery",
    });
    setRecommendationRefreshKey((current) => current + 1);
    setCartItems([]);
    clearGuestCart();
    setCheckoutOpen(false);
    setOrderConfirmation(order);

    // Refresh the product list so updated stock is reflected.
    setReloadKey((current) => current + 1);
  } catch (err) {
    setCheckoutError(
      err.message || "Unable to place your order. Please try again."
    );
  } finally {
    setCheckoutLoading(false);
  }
};

  const handleCategorySelect = (category) => {
    setActiveCategory(category);

    document.getElementById("products")?.scrollIntoView({
      behavior: "smooth",
    });
  };

  return (
    <div className="app">
      <Navbar
        cartCount={cartCount}
        searchQuery={searchQuery}
        onSearchChange={(value) => {
        setSearchQuery(value);

         if (!value.trim()) {
        setSubmittedSearchQuery("");
          }
          }}
        user={user}
        onAccountClick={() => setShowAuthModal(true)}
        onLogout={handleLogout}
        onCartClick={() => setCartOpen(true)}
        onSearchSubmit={handleSearchSubmit}
        onTopPicksClick={handleTopPicksClick}
        onAdminClick={() => setShowAdminDashboard(true)}
      />
          {showAdminDashboard && user?.role === "admin" ? (
  <AdminDashboard
    onBack={() => setShowAdminDashboard(false)}
  />
) : (
      <main>
  {productDetailsLoading ? (
    <div className="products-message">
      <div className="loading-spinner"></div>
      <p>Loading product details...</p>
    </div>
  ) : productDetailsError ? (
    <div className="products-message error-message">
      <h3>Unable to open this product</h3>
      <p>{productDetailsError}</p>
      <button
        className="retry-button"
        onClick={() => {
          setProductDetailsError("");
          setSelectedProduct(null);
        }}
      >
        Back to shopping
      </button>
    </div>
  ) : selectedProduct ? (
    <ProductDetails
      product={selectedProduct}
      relatedProducts={products
        .filter(
          (item) =>
            item.category === selectedProduct.category &&
            item._id !== selectedProduct._id
        )
        .slice(0, 4)}
      onBack={() => {
        setSelectedProduct(null);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }}
      onAddToCart={handleAddToCart}
      onOpenProduct={handleOpenProduct}
    />
  ) : (
    <>
      <Hero
        user={user}
        onTopPicksClick={handleTopPicksClick}
      />

      <CategorySection
        categories={categories}
        onSelectCategory={handleCategorySelect}
      />

      <section className="section products-section" id="products">
        <div className="products-heading">
          <div>
            <span className="section-label">OUR COLLECTION</span>

            <h2>
  {submittedSearchQuery
    ? `Search results for "${submittedSearchQuery}"`
    : "Explore our products"}
</h2>

<p>
  {submittedSearchQuery
    ? "Products ranked according to your search preferences."
    : "Find something you'll love."}
</p>

          </div>

          <span className="product-count">
            {products.length} products
          </span>
        </div>

        <div className="filter-bar">
          <button
            className={`filter-button ${
              activeCategory === "All" ? "active" : ""
            }`}
            onClick={() => setActiveCategory("All")}
          >
            All
          </button>

          {categories.map((category) => (
            <button
              key={category.name}
              className={`filter-button ${
                activeCategory === category.name ? "active" : ""
              }`}
              onClick={() => setActiveCategory(category.name)}
            >
              {category.name}
            </button>
          ))}

          <button
            className={`filter-button ${
              activeCategory === "Accessories" ? "active" : ""
            }`}
            onClick={() => setActiveCategory("Accessories")}
          >
            Accessories
          </button>
        </div>

        {loading ? (
          <div className="products-message">
            <div className="loading-spinner"></div>
            <p>Loading products...</p>
          </div>
        ) : error ? (
          <div className="products-message error-message">
            <h3>Something went wrong</h3>
            <p>{error}</p>
            <button
              className="retry-button"
              onClick={() => setReloadKey((current) => current + 1)}
            >
              Try again
            </button>
          </div>
        ) : products.length === 0 ? (
          <div className="empty-results">
            <h3>No products found</h3>
            <p>
              Try changing your search or selecting another category.
            </p>
            <button
              className="retry-button"
             onClick={() => {
               setSearchQuery("");
               setSubmittedSearchQuery("");
               setActiveCategory("All");
               }}
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="product-grid">
            {products.map((product) => (
              <ProductCard
                key={product._id}
                product={product}
                onAddToCart={handleAddToCart}
                onOpen={handleOpenProduct}
              />
            ))}
          </div>
        )}
      </section>
                {user && (
        <RecommendationsSection
          user={user}
          onAddToCart={handleAddToCart}
          onOpenProduct={handleOpenProduct}
          refreshKey={recommendationRefreshKey}
        />
      )}
      <section className="recommendation-banner">
        <div>
          <span className="section-label">DISCOVER MORE</span>
          <h2>Shopping made smarter.</h2>
          <p>
            Discover products that match your interests with personalized
            recommendations.
          </p>
        </div>
      </section>
    </>
  )}
</main>
      )} 
<section className="about-section" id="about">
  <div className="about-content">
    <span className="section-label">ABOUT STELLAR</span>

    <h2>A smarter way to discover what you love.</h2>

    <p>
      Stellar brings together products from different categories
      in one convenient shopping experience. With AI-powered
      recommendations and intelligent search, we help you discover
      products that match your interests and make shopping easier.
    </p>

    <div className="about-features">
      <div>
        <strong>01</strong>
        <span>Discover products across multiple categories.</span>
      </div>

      <div>
        <strong>02</strong>
        <span>Get recommendations based on your interests.</span>
      </div>

      <div>
        <strong>03</strong>
        <span>Find what you need with smarter search.</span>
      </div>
    </div>
  </div>
</section>

      <footer className="footer">
        <div className="footer-brand">
          <span className="brand-mark">S</span>
          STELLAR
        </div>

        <p>Your destination for everyday essentials and more.</p>

        <span>
          © {new Date().getFullYear()} Stellar. All rights reserved.
        </span>
      </footer>

      {showAuthModal && (
        <AuthModal
          onClose={() => setShowAuthModal(false)}
          onAuthenticated={handleAuthenticated}
        />
      )}

      <CartDrawer
        open={cartOpen}
        items={cartItems}
        subtotal={cartSubtotal}
        onClose={() => setCartOpen(false)}
        onUpdateQuantity={handleUpdateQuantity}
        onRemove={handleRemoveFromCart}
        onCheckout={handleCheckoutClick}
      />
      {checkoutOpen && (
  <CheckoutModal
    subtotal={cartSubtotal}
    loading={checkoutLoading}
    error={checkoutError}
    onClose={() => {
      setCheckoutOpen(false);
      setCheckoutError("");
    }}
    onSubmit={handlePlaceOrder}
  />
)}

{orderConfirmation && (
  <CheckoutModal
    subtotal={orderConfirmation.subtotal}
    order={orderConfirmation}
    onClose={() => setOrderConfirmation(null)}
  />
)}

      {cartError && (
        <div className="toast cart-error-toast" role="alert">
          {cartError}
          <button
            onClick={() => setCartError("")}
            aria-label="Dismiss message"
          >
            ×
          </button>
        </div>
      )}

      {cartLoading && (
        <div className="cart-loading-indicator">
          Updating cart...
        </div>
      )}
    </div>
  );
}

export default App;
