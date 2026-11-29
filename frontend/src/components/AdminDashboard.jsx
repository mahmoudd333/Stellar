import { useEffect, useState } from "react";
import {
  getAdminAnalytics,
} from "../services/api";
import {
  ArrowLeft,
  Eye,
  MousePointerClick,
  ShoppingCart,
  TrendingUp,
  RefreshCw,
} from "lucide-react";
import "./AdminDashboard.css";

function MetricCard({ title, value, description, icon: Icon }) {
  return (
    <div className="analytics-metric">
      <div className="analytics-metric-top">
        <span>{title}</span>
        <span className="analytics-metric-icon">
          <Icon size={19} />
        </span>
      </div>

      <strong>{value}</strong>
      <p>{description}</p>
    </div>
  );
}

export default function AdminDashboard({ onBack }) {
  const [days, setDays] = useState(30);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadAnalytics() {
      try {
        setLoading(true);
        setError("");

        const data = await getAdminAnalytics({
          days,
          signal: controller.signal,
        });

        setAnalytics(data);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(
            err.message || "Unable to load analytics."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadAnalytics();

    return () => controller.abort();
  }, [days, retryKey]);

  const summary = analytics?.summary;

  return (
    <section className="admin-dashboard">
      <div className="admin-dashboard-header">
        <div>
          <button
            className="admin-back-button"
            onClick={onBack}
          >
            <ArrowLeft size={17} />
            Back to storefront
          </button>

          <span className="section-label">
            STELLAR ADMINISTRATION
          </span>

          <h1>Recommendation Analytics</h1>

          <p>
            Monitor how customers interact with Stellar's
            AI-powered recommendations.
          </p>
        </div>

        <div className="analytics-period">
          <label htmlFor="analytics-days">
            Reporting period
          </label>

          <select
            id="analytics-days"
            value={days}
            onChange={(event) => setDays(Number(event.target.value))}
          >
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="products-message">
          <div className="loading-spinner"></div>
          <p>Loading recommendation analytics...</p>
        </div>
      ) : error ? (
        <div className="products-message error-message">
          <h3>Unable to load analytics</h3>
          <p>{error}</p>

          <button
            className="retry-button"
            onClick={() => setRetryKey((current) => current + 1)}
          >
            <RefreshCw size={15} />
            Try again
          </button>
        </div>
      ) : (
        <>
          <div className="analytics-period-note">
            Showing activity from the last {analytics.periodDays} days.
            Purchase attribution uses a seven-day recommendation-click window.
          </div>

          <div className="analytics-metrics-grid">
            <MetricCard
              title="Recommendation impressions"
              value={summary.impressions.toLocaleString()}
              description="Times recommended products were displayed"
              icon={Eye}
            />

            <MetricCard
              title="Recommendation clicks"
              value={summary.clicks.toLocaleString()}
              description="Interactions with recommended products"
              icon={MousePointerClick}
            />

            <MetricCard
              title="Click-through rate"
              value={`${summary.ctr}%`}
              description="Clicks divided by impressions"
              icon={TrendingUp}
            />

            <MetricCard
              title="Attributed purchases"
              value={summary.attributedPurchases.toLocaleString()}
              description={`${summary.conversionRate}% of recommendation clicks`}
              icon={ShoppingCart}
            />
          </div>

          <section className="analytics-panel">
            <div className="analytics-panel-heading">
              <div>
                <h2>Recommendation type performance</h2>
                <p>
                  Compare personalized recommendations with popular picks.
                </p>
              </div>
            </div>

            <div className="analytics-table-wrapper">
              <table className="analytics-table">
                <thead>
                  <tr>
                    <th>Recommendation type</th>
                    <th>Impressions</th>
                    <th>Clicks</th>
                    <th>CTR</th>
                    <th>Purchases</th>
                    <th>Conversion</th>
                  </tr>
                </thead>

                <tbody>
                  {analytics.modePerformance.map((item) => (
                    <tr key={item.mode}>
                      <td>
                        <strong>
                          {item.mode === "personalized"
                            ? "Personalized"
                            : "Popular"}
                        </strong>
                      </td>
                      <td>{item.impressions.toLocaleString()}</td>
                      <td>{item.clicks.toLocaleString()}</td>
                      <td>{item.ctr}%</td>
                      <td>{item.purchases.toLocaleString()}</td>
                      <td>{item.conversionRate}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="analytics-panel">
            <div className="analytics-panel-heading">
              <div>
                <h2>Top-performing products</h2>
                <p>
                  Products ranked by recommendation clicks.
                </p>
              </div>
            </div>

            {analytics.topProducts.length === 0 ? (
              <div className="analytics-empty">
                No recommendation activity has been recorded yet.
                Visit the storefront as a customer to generate analytics.
              </div>
            ) : (
              <div className="analytics-table-wrapper">
                <table className="analytics-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Category</th>
                      <th>Impressions</th>
                      <th>Clicks</th>
                      <th>CTR</th>
                      <th>Purchases</th>
                    </tr>
                  </thead>

                  <tbody>
                    {analytics.topProducts.map((product) => (
                      <tr key={product.productId}>
                        <td>
                          <div className="analytics-product">
                            <img
                              src={product.image}
                              alt={product.name}
                            />
                            <strong>{product.name}</strong>
                          </div>
                        </td>
                        <td>{product.category}</td>
                        <td>{product.impressions}</td>
                        <td>{product.clicks}</td>
                        <td>{product.ctr}%</td>
                        <td>{product.purchases}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </section>
  );
}
