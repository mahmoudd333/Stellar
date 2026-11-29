const express = require("express");

const BehaviorEvent = require("../models/BehaviorEvent");
const Product = require("../models/Product");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);

function getPopularFallback(products, limit) {
  return [...products]
    .filter((product) => product.stock > 0)
    .sort((a, b) => {
      if (b.rating !== a.rating) {
        return b.rating - a.rating;
      }

      return b.stock - a.stock;
    })
    .slice(0, limit)
    .map((product) => ({
      ...product,
      recommendationScore: product.rating / 5,
      recommendationReason: "A popular pick to help you get started.",
    }));
}

// GET /api/recommendations
router.get("/", async (req, res, next) => {
  try {
    const requestedLimit = Number.parseInt(req.query.limit, 10) || 8;
    const limit = Math.min(Math.max(requestedLimit, 1), 12);

    const historyStart = new Date();
    historyStart.setDate(historyStart.getDate() - 180);

    const [events, products] = await Promise.all([
      BehaviorEvent.find({
        user: req.user._id,
        eventType: {
          $in: ["product_view", "add_to_cart", "purchase"],
        },
        product: { $ne: null },
        createdAt: { $gte: historyStart },
      })
        .sort({ createdAt: -1 })
        .limit(300)
        .populate("product", "_id")
        .lean(),

      Product.find({
        stock: { $gt: 0 },
      }).lean(),
    ]);

    if (products.length === 0) {
      return res.status(200).json({
        success: true,
        mode: "popular",
        recommendations: [],
      });
    }

    const aiServiceUrl = (
      process.env.AI_SERVICE_URL || "http://127.0.0.1:8000"
    ).replace(/\/+$/, "");

    const payload = {
      limit,
      products: products.map((product) => ({
        id: product._id.toString(),
        name: product.name,
        category: product.category,
        description: product.description || "",
        price: product.price,
        rating: product.rating || 0,
        stock: product.stock,
        tags: product.tags || [],
      })),
      interactions: events
        .filter((event) => event.product?._id)
        .map((event) => ({
          productId: event.product._id.toString(),
          eventType: event.eventType,
          createdAt: event.createdAt,
        })),
    };

    let aiResult;

    try {
      const aiResponse = await fetch(
        `${aiServiceUrl}/recommendations/rank`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(8000),
        }
      );

      if (!aiResponse.ok) {
        throw new Error(
          `AI service returned status ${aiResponse.status}.`
        );
      }

      aiResult = await aiResponse.json();

      if (
        !aiResult.success ||
        !Array.isArray(aiResult.recommendations)
      ) {
        throw new Error("Invalid response from AI service.");
      }
    } catch (error) {
      console.error(
        "Recommendation service unavailable. Using popular products:",
        error.message
      );

      return res.status(200).json({
        success: true,
        mode: "popular",
        recommendations: getPopularFallback(products, limit),
      });
    }

    const productMap = new Map(
      products.map((product) => [product._id.toString(), product])
    );

    const recommendations = aiResult.recommendations
      .map((item) => {
        const product = productMap.get(item.productId);

        if (!product) return null;

        return {
          ...product,
          recommendationScore: item.score,
          recommendationReason: item.reason,
        };
      })
      .filter(Boolean);

    return res.status(200).json({
      success: true,
      mode: aiResult.mode || "personalized",
      recommendations,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
