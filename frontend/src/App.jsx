import { useEffect, useState } from "react";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import CategorySection from "./components/CategorySection";
import ProductCard from "./components/ProductCard";
import { categories } from "./data/products";
import { getProducts } from "./services/api";
import "./App.css";

function App() {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [cartCount, setCartCount] = useState(0);

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let isMounted = true;

    const fetchProducts = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await getProducts({
          search: searchQuery,
          category: activeCategory,
        });

        if (isMounted) {
          setProducts(data);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || "Unable to load products.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchProducts();

    return () => {
      isMounted = false;
    };
  }, [searchQuery, activeCategory, reloadKey]);

  const handleAddToCart = () => {
    setCartCount((currentCount) => currentCount + 1);
  };

  return (
    <div className="app">
      <Navbar
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        cartCount={cartCount}
      />

      <main>
        <Hero />

        <CategorySection
          categories={categories}
          activeCategory={activeCategory}
          setActiveCategory={setActiveCategory}
        />

        <section className="products-section" id="products">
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
            <div className="products-message">
              <h3>No products found</h3>
              <p>Try changing your search or selecting another category.</p>
            </div>
          ) : (
            <div className="products-grid">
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
        <div className="footer-content">
          <h2>Stellar</h2>
          <p>Your destination for everyday essentials and more.</p>
          <span>© {new Date().getFullYear()} Stellar. All rights reserved.</span>
        </div>
      </footer>
    </div>
  );
}

export default App;
