import { useEffect, useState } from "react";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import CategorySection from "./components/CategorySection";
import ProductCard from "./components/ProductCard";
import AuthModal from "./components/AuthModal";
import { categories } from "./data/products";
import { getProducts, getCurrentUser, logoutUser } from "./services/api";
import "./App.css";

function App() {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [cartCount, setCartCount] = useState(0);

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [showAuthModal, setShowAuthModal] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    const fetchProducts = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await getProducts({
          search: searchQuery,
          category: activeCategory,
          signal: controller.signal,
        });

        setProducts(data);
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

    return () => {
      controller.abort();
    };
  }, [searchQuery, activeCategory, reloadKey]);

  useEffect(() => {
    let isMounted = true;

    const checkSession = async () => {
      try {
        const currentUser = await getCurrentUser();

        if (isMounted) {
          setUser(currentUser);
        }
      } catch (err) {
        console.error("Unable to restore customer session:", err);
      } finally {
        if (isMounted) {
          setAuthLoading(false);
        }
      }
    };

    checkSession();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleAddToCart = () => {
    setCartCount((currentCount) => currentCount + 1);
  };

  const handleCategorySelect = (category) => {
    setActiveCategory(category);

    document.getElementById("products")?.scrollIntoView({
      behavior: "smooth",
    });
  };

  const handleAuthenticated = (authenticatedUser) => {
    setUser(authenticatedUser);
    setShowAuthModal(false);
  };

  const handleLogout = async () => {
    try {
      await logoutUser();
      setUser(null);
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  return (
    <div className="app">
      <Navbar
        cartCount={cartCount}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        user={user}
        onAccountClick={() => setShowAuthModal(true)}
        onLogout={handleLogout}
      />

      <main>
        <Hero />

        <CategorySection
          categories={categories}
          onSelectCategory={handleCategorySelect}
        />

        <section className="section products-section" id="products">
          <div className="products-heading">
            <div>
              <span className="section-label">OUR COLLECTION</span>
              <h2>Explore our products</h2>
              <p>Find something you'll love.</p>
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
                />
              ))}
            </div>
          )}
        </section>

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
      </main>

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
    </div>
  );
}

export default App;
