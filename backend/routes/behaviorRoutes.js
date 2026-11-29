const express = require("express");
const mongoose = require("mongoose");

const BehaviorEvent = require("../models/BehaviorEvent");
const Product = require("../models/Product");
const { optionalProtect } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(optionalProtect);

// POST /api/behavior
router.post("/", async (req, res, next) => {
  try {
    const {
      eventType,
      sessionId,
      productId,
      searchQuery,
      recommendationMode,
    } = req.body;

    const allowedEvents = [
      "product_view",
      "search",
      "add_to_cart",
      "recommendation_impression",
      "recommendation_click",
    ];

    if (!allowedEvents.includes(eventType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid behavior event type.",
      });
    }

    if (
      typeof sessionId !== "string" ||
      !/^[a-f0-9-]{36}$/i.test(sessionId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid session identifier.",
      });
    }

    const isRecommendationEvent = [
      "recommendation_impression",
      "recommendation_click",
    ].includes(eventType);

    if (isRecommendationEvent && !req.user) {
      return res.status(401).json({
        success: false,
        message: "Sign in to record recommendation activity.",
      });
    }

    if (
      isRecommendationEvent &&
      !["personalized", "popular"].includes(recommendationMode)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid recommendation mode.",
      });
    }

    let product = null;
    let cleanSearchQuery = "";

    if (eventType === "search") {
      if (
        typeof searchQuery !== "string" ||
        !searchQuery.trim() ||
        searchQuery.trim().length > 200
      ) {
        return res.status(400).json({
          success: false,
          message: "A valid search query is required.",
        });
      }

      cleanSearchQuery = searchQuery.trim();
    } else {
      if (
        typeof productId !== "string" ||
        !mongoose.isValidObjectId(productId)
      ) {
        return res.status(400).json({
          success: false,
          message: "A valid product ID is required.",
        });
      }

      product = await Product.findById(productId).select("_id");

      if (!product) {
        return res.status(404).json({
          success: false,
          message: "Product not found.",
        });
      }
    }

    await BehaviorEvent.create({
      eventType,
      user: req.user?._id || null,
      sessionId,
      product: product?._id || null,
      searchQuery: cleanSearchQuery,
      recommendationMode: isRecommendationEvent
        ? recommendationMode
        : null,
    });

    return res.status(201).json({
      success: true,
      message: "Behavior event recorded.",
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
