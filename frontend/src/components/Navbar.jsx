import { Search, ShoppingBag, UserRound, Menu, X } from "lucide-react";
import { useState } from "react";

export default function Navbar({ cartCount, searchQuery, onSearchChange }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSearchKeyDown = (event) => {
    if (event.key === "Enter") {
      event.preventDefault();

      document.getElementById("products")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <a href="#" className="brand">
          <span className="brand-mark">S</span>
          <span>STELLAR</span>
        </a>

        <nav className={`nav-links ${mobileMenuOpen ? "nav-open" : ""}`}>
          <a href="#home" onClick={() => setMobileMenuOpen(false)}>Home</a>
          <a href="#categories" onClick={() => setMobileMenuOpen(false)}>Categories</a>
          <a href="#products" onClick={() => setMobileMenuOpen(false)}>Shop</a>
          <a href="#about" onClick={() => setMobileMenuOpen(false)}>About</a>
        </nav>

        <div className="nav-actions">
          <label className="nav-search">
            <Search size={18} />
            <input
              type="search"
              placeholder="Search products..."
              value={searchQuery}
              onChange={(event) => onSearchChange(event.target.value)}
              onKeyDown={handleSearchKeyDown}
            />
          </label>

          <button className="icon-button" aria-label="Account">
            <UserRound size={21} />
          </button>

          <button
            className="icon-button cart-button"
            aria-label={`Shopping bag, ${cartCount} items`}
          >
            <ShoppingBag size={21} />
            {cartCount > 0 && <span className="cart-count">{cartCount}</span>}
          </button>

          <button
            className="mobile-menu-button icon-button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle navigation"
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>
    </header>
  );
}
