import { ArrowRight, Sparkles } from "lucide-react";

export default function Hero({ user, onTopPicksClick }) {
  return (
    <section className="hero" id="home">
      <div className="hero-content">
        <span className="eyebrow">DISCOVER SOMETHING NEW</span>

        <h1>
          Everything you love.<br />
          <span>All in one place.</span>
        </h1>

        <p>
          Explore a world of carefully selected products.
          Find your next favorite with Stellar.
        </p>

        <div className="hero-buttons">
          <a href="#products" className="primary-button">
            Explore collection <ArrowRight size={18} />
          </a>

          <button
            className="top-picks-button"
            onClick={onTopPicksClick}
          >
            <Sparkles size={17} />
            {user ? "Top Picks for You" : "Discover Your Top Picks"}
          </button>
        </div>

        <div className="hero-note">
          <span className="hero-note-line" />
          <span>Discover more. Live better.</span>
        </div>
      </div>

      <div className="hero-image">
        <img
          src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1200"
          alt="Modern lifestyle shopping collection"
        />

        <div className="hero-image-label">
          <span>THE STELLAR EDIT</span>
          <strong>Made for your everyday.</strong>
        </div>
      </div>
    </section>
  );
}
