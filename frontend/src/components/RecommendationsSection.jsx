import { useEffect, useState } from "react";
import ProductCard from "./ProductCard";
import { getRecommendations } from "../services/api";
import { trackBehaviorEvent } from "../services/behaviorTracking";

export default function RecommendationsSection({
  user,
  onAddToCart,
  onOpenProduct,
  refreshKey,
}) {
  const [recommendations, setRecommendations] = useState([]);
  const [mode, setMode] = useState("popular");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    if (!user) {
      setRecommendations([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    async function loadRecommendations() {
      try {
        setLoading(true);
        setError("");

        const result = await getRecommendations({
          limit: 8,
          signal: controller.signal,
        });

        setRecommendations(result.recommendations || []);
        setMode(result.mode || "popular");
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(
            err.message || "Unable to load recommendations."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadRecommendations();

    return () => controller.abort();
  }, [user?._id, refreshKey, retryKey]);

  useEffect(() => {
    if (!user || !recommendations.length || loading) return;

    recommendations.forEach((product) => {
      trackBehaviorEvent({
        eventType: "recommendation_impression",
        productId: product._id,
        recommendationMode: mode,
      });
    });
  }, [recommendations, mode, user?._id, loading]);

  if (!user) return null;

  const handleRecommendedOpen = (product) => {
    trackBehaviorEvent({
      eventType: "recommendation_click",
      productId: product._id,
      recommendationMode: mode,
    });

    onOpenProduct(product);
  };

  const handleRecommendedAdd = (product) => {
    trackBehaviorEvent({
      eventType: "recommendation_click",
      productId: product._id,
      recommendationMode: mode,
    });

    onAddToCart(product);
  };

  return (
    <section
      className="section recommendations-section"
      id="top-picks"
    >
      <div className="products-heading">
        <div>
          <span className="section-label">STELLAR AI</span>
          <h2>Picked for you</h2>

          <p>
            {mode === "personalized"
              ? "Recommendations based on your browsing, cart and purchase activity."
              : "Explore some popular products while we learn what you like."}
          </p>
        </div>

        {mode === "personalized" && (
          <span className="recommendation-status">
            Personalized for you
          </span>
        )}
      </div>

      {loading ? (
        <div className="products-message">
          <div className="loading-spinner"></div>
          <p>Finding products for you...</p>
        </div>
      ) : error ? (
        <div className="products-message error-message">
          <p>{error}</p>
          <button
            className="retry-button"
            onClick={() => setRetryKey((current) => current + 1)}
          >
            Try again
          </button>
        </div>
      ) : recommendations.length === 0 ? (
        <div className="products-message">
          <p>No recommendations are available right now.</p>
        </div>
      ) : (
        <div className="product-grid">
          {recommendations.map((product) => (
            <div className="recommendation-item" key={product._id}>
              <ProductCard
                product={product}
                onAddToCart={handleRecommendedAdd}
                onOpen={handleRecommendedOpen}
              />

              {product.recommendationReason && (
                <p className="recommendation-reason">
                  {product.recommendationReason}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
