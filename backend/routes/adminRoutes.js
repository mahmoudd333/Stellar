const express = require("express");

const BehaviorEvent = require("../models/BehaviorEvent");
const { protect, requireAdmin } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect, requireAdmin);

// GET /api/admin/analytics?days=30
router.get("/analytics", async (req, res, next) => {
  try {
    const requestedDays = Number.parseInt(req.query.days, 10) || 30;
    const days = Math.min(Math.max(requestedDays, 1), 90);

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const recommendationEvents = await BehaviorEvent.find({
      eventType: {
        $in: [
          "recommendation_impression",
          "recommendation_click",
        ],
      },
      user: { $ne: null },
      createdAt: { $gte: startDate },
    })
      .populate("product", "name category image")
      .sort({ createdAt: -1 })
      .lean();

    const purchaseEvents = await BehaviorEvent.find({
      eventType: "purchase",
      user: { $ne: null },
      product: { $ne: null },
      createdAt: { $gte: startDate },
    })
      .select("user product createdAt")
      .lean();

    const impressions = recommendationEvents.filter(
      (event) => event.eventType === "recommendation_impression"
    );

    const clicks = recommendationEvents.filter(
      (event) => event.eventType === "recommendation_click"
    );

    const productStats = new Map();

    function getProductStats(event) {
      const productId = event.product?._id?.toString();

      if (!productId) return null;

      if (!productStats.has(productId)) {
        productStats.set(productId, {
          productId,
          name: event.product.name,
          category: event.product.category,
          image: event.product.image,
          impressions: 0,
          clicks: 0,
          purchases: 0,
        });
      }

      return productStats.get(productId);
    }

    const modeStats = {
      personalized: {
        impressions: 0,
        clicks: 0,
        purchases: 0,
      },
      popular: {
        impressions: 0,
        clicks: 0,
        purchases: 0,
      },
    };

    for (const event of impressions) {
      const mode = event.recommendationMode;

      if (!modeStats[mode]) continue;

      modeStats[mode].impressions += 1;

      const stats = getProductStats(event);

      if (stats) stats.impressions += 1;
    }

    for (const event of clicks) {
      const mode = event.recommendationMode;

      if (!modeStats[mode]) continue;

      modeStats[mode].clicks += 1;

      const stats = getProductStats(event);

      if (stats) stats.clicks += 1;
    }

    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;

    // Attribute a purchase to the most recent recommendation click
    // for the same customer and product within the previous 7 days.
    for (const purchase of purchaseEvents) {
      const matchingClicks = clicks.filter((click) =>
        click.user.toString() === purchase.user.toString() &&
        click.product?._id?.toString() === purchase.product.toString() &&
        click.createdAt <= purchase.createdAt &&
        click.createdAt >= new Date(
          purchase.createdAt.getTime() - sevenDaysMs
        )
      );

      if (!matchingClicks.length) continue;

      matchingClicks.sort(
        (a, b) => b.createdAt - a.createdAt
      );

      const attributedClick = matchingClicks[0];
      const mode = attributedClick.recommendationMode;

      if (!modeStats[mode]) continue;

      modeStats[mode].purchases += 1;

      const productId = purchase.product.toString();
      const stats = productStats.get(productId);

      if (stats) stats.purchases += 1;
    }

    const totalImpressions = impressions.length;
    const totalClicks = clicks.length;

    const totalAttributedPurchases =
      modeStats.personalized.purchases +
      modeStats.popular.purchases;

    const ctr = totalImpressions
      ? (totalClicks / totalImpressions) * 100
      : 0;

    const conversionRate = totalClicks
      ? (totalAttributedPurchases / totalClicks) * 100
      : 0;

    const modePerformance = Object.entries(modeStats).map(
      ([mode, stats]) => ({
        mode,
        ...stats,
        ctr: stats.impressions
          ? Number(
              ((stats.clicks / stats.impressions) * 100).toFixed(2)
            )
          : 0,
        conversionRate: stats.clicks
          ? Number(
              ((stats.purchases / stats.clicks) * 100).toFixed(2)
            )
          : 0,
      })
    );

    const topProducts = [...productStats.values()]
      .sort((a, b) => {
        if (b.clicks !== a.clicks) {
          return b.clicks - a.clicks;
        }

        return b.impressions - a.impressions;
      })
      .slice(0, 10)
      .map((product) => ({
        ...product,
        ctr: product.impressions
          ? Number(
              ((product.clicks / product.impressions) * 100).toFixed(2)
            )
          : 0,
      }));

    return res.status(200).json({
      success: true,
      periodDays: days,
      summary: {
        impressions: totalImpressions,
        clicks: totalClicks,
        ctr: Number(ctr.toFixed(2)),
        attributedPurchases: totalAttributedPurchases,
        conversionRate: Number(conversionRate.toFixed(2)),
      },
      modePerformance,
      topProducts,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
