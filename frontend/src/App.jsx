import { useMemo, useState } from "react";
import { ArrowRight, Check, Sparkles } from "lucide-react";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import CategorySection from "./components/CategorySection";
import ProductCard from "./components/ProductCard";
import { categories, products } from "./data/products";
import "./App.css";

function App() {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [cart, setCart] = useState([]);
  const [notice, setNotice] = useState("");

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesCategory =
        activeCategory === "All" || product.category === activeCategory;

      const query = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !query ||
        product.name.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query);

      return matchesCategory && matchesSearch;
    });
  }, [activeCategory, searchQuery]);

  function addToCart(product) {
    setCart((currentCart) => [...currentCart, product]);
    setNotice(`${product.name} added to your bag`);
    window.setTimeout(() => setNotice(""), 2500);
  }

  function selectCategory(category) {
    setActiveCategory(category);
    document.getElementById("products")?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <>
      <Navbar
        cartCount={cart.length}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      <main>
        <Hero />

        <CategorySection
          categories={categories}
          onSelectCategory={selectCategory}
        />

        <section className="section products-section" id="products">
          <div className="section-heading">
            <div>
              <span className="eyebrow">OUR SELECTION</span>
              <h2>Find your next favorite</h2>
            </div>
            <span className="product-count">
              {filteredProducts.length} products
            </span>
          </div>

          <div className="filter-bar">
            {["All", ...categories.map((category) => category.name), "Accessories"].map((category) => (
              <button
                key={category}
                className={`filter-button ${activeCategory === category ? "active" : ""}`}
                onClick={() => setActiveCategory(category)}
              >
                {category}
              </button>
            ))}
          </div>

          {filteredProducts.length > 0 ? (
            <div className="product-grid">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onAddToCart={addToCart}
                />
              ))}
            </div>
          ) : (
            <div className="empty-results">
              <h3>No products found</h3>
              <p>Try another search or choose a different category.</p>
              <button
                className="primary-button"
                onClick={() => {
                  setSearchQuery("");
                  setActiveCategory("All");
                }}
              >
                Clear filters
              </button>
            </div>
          )}
        </section>

        <section className="recommendation-banner">
          <div className="recommendation-icon"><Sparkles size={24} /></div>
          <div>
            <span className="eyebrow">A SMARTER WAY TO SHOP</span>
            <h2>Discover products picked for you.</h2>
            <p>
              Stellar's intelligent recommendations will help you find
              products that match your interests.
            </p>
          </div>
          <a href="#products" className="banner-link">
            Explore products <ArrowRight size={18} />
          </a>
        </section>
      </main>

      <footer className="footer" id="about">
        <a href="#home" className="brand footer-brand">
          <span className="brand-mark">S</span>
          <span>STELLAR</span>
        </a>
        <p>Discover more. Live better.</p>
        <span>© {new Date().getFullYear()} Stellar. All rights reserved.</span>
      </footer>

      {notice && (
        <div className="toast" role="status">
          <Check size={18} /> {notice}
        </div>
      )}
    </>
  );
}

export default App;
