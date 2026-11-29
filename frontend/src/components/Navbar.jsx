import {
  Search,
  ShoppingBag,
  UserRound,
  Menu,
  X,
  LogOut,
} from "lucide-react";
import { useState } from "react";

export default function Navbar({
  cartCount,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  user,
  onAccountClick,
  onLogout,
  onCartClick,
  onTopPicksClick,
  onAdminClick,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  const handleSearchKeyDown = (event) => {
  if (event.key === "Enter") {
    event.preventDefault();

    if (searchQuery.trim()) {
      onSearchSubmit?.(searchQuery.trim());
    }

    document.getElementById("products")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }
};

  const handleAccountClick = () => {
    if (user) {
      setAccountMenuOpen((current) => !current);
    } else {
      onAccountClick();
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
          <button
              className="nav-picks-link"
              onClick={() => {
              setMobileMenuOpen(false);
              onTopPicksClick();
                  }}
                 >
            {user ? "Top Picks for You" : "Unlock Top Picks"}
          </button>

            {user?.role === "admin" && (
          <button
            className="nav-admin-link"
             onClick={() => {
             setMobileMenuOpen(false);
             onAdminClick();
             }}
           >
                 Admin Analytics
          </button>

           )}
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

          <div className="account-wrapper">
            <button
              className="icon-button"
              aria-label="Account"
              aria-expanded={accountMenuOpen}
              onClick={handleAccountClick}
            >
              <UserRound size={21} />
            </button>

            {user && accountMenuOpen && (
              <div className="account-dropdown">
                <strong>{user.name}</strong>
                <span>{user.email}</span>

                <button
                  onClick={() => {
                    setAccountMenuOpen(false);
                    onLogout();
                  }}
                >
                  <LogOut size={16} />
                  Sign out
                </button>
              </div>
            )}
          </div>

          <button
            className="icon-button cart-button"
            aria-label={`Shopping bag, ${cartCount} items`}
            onClick={onCartClick}
          >
            <ShoppingBag size={21} />
            {cartCount > 0 && (
              <span className="cart-count">{cartCount}</span>
            )}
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
