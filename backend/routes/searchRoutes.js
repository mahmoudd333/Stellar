const express = require("express");
const Product = require("../models/Product");

const router = express.Router();

function getKeywordFallback(products, query, limit) {
  const words = query
    .toLowerCase()
    .replace(/[^\w\s.-]/g, " ")
    .split(/\s+/)
    .filter((word) =>
      word.length > 1 &&
      ![
        "under",
        "below",
        "less",
        "than",
        "the",
        "for",
        "with",
        "and",
      ].includes(word)
    );

  const priceMatch = query.match(
    /(?:under|below|less than|maximum|max|up to|within|budget)\s*\$?\s*([\d,]+(?:\.\d+)?)/i
  );

  const maxPrice = priceMatch
    ? Number(priceMatch[1].replace(/,/g, ""))
    : null;

  return products
    .filter((product) =>
      maxPrice === null || product.price <= maxPrice
    )
    .map((product) => {
      const searchableText = [
        product.name,
        product.category,
        product.description,
        ...(product.tags || []),
        ...(product.colors || []),
        ...(product.seasons || []),
        ...(product.useCases || []),
      ]
        .join(" ")
        .toLowerCase();

      const matches = words.filter((word) =>
        searchableText.includes(word)
      ).length;

      return { product, matches };
    })
    .filter((item) => words.length === 0 || item.matches > 0)
    .sort((a, b) => {
      if (b.matches !== a.matches) {
        return b.matches - a.matches;
      }

      return (b.product.rating || 0) - (a.product.rating || 0);
    })
    .slice(0, limit)
    .map((item) => item.product);
}

// POST /api/search/semantic
router.post("/semantic", async (req, res, next) => {
  try {
    const query =
      typeof req.body.query === "string"
        ? req.body.query.trim().slice(0, 200)
        : "";

    if (query.length < 2) {
      return res.status(400).json({
        success: false,
        message: "Please enter a search query with at least 2 characters.",
      });
    }

    const category =
      typeof req.body.category === "string"
        ? req.body.category.trim()
        : "All";

    const requestedLimit = Number.parseInt(req.body.limit, 10) || 24;
    const limit = Math.min(Math.max(requestedLimit, 1), 50);

    const filter = {
      stock: { $gt: 0 },
    };

    if (category && category !== "All") {
      filter.category = category;
    }

    const products = await Product.find(filter).lean();

    if (products.length === 0) {
      return res.status(200).json({
        success: true,
        mode: "semantic",
        query,
        count: 0,
        products: [],
        appliedFilters: {},
      });
    }

    const aiServiceUrl = (
      process.env.AI_SERVICE_URL || "http://127.0.0.1:8000"
    ).replace(/\/+$/, "");

    const payload = {
      query,
      category: category === "All" ? null : category,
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
        colors: product.colors || [],
        seasons: product.seasons || [],
        useCases: product.useCases || [],
      })),
    };

    try {
      const aiResponse = await fetch(
        `${aiServiceUrl}/search/semantic`,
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

      const aiResult = await aiResponse.json();

      if (
        !aiResult.success ||
        !Array.isArray(aiResult.results)
      ) {
        throw new Error("Invalid semantic search response.");
      }

      const productMap = new Map(
        products.map((product) => [
          product._id.toString(),
          product,
        ])
      );

      const rankedProducts = aiResult.results
        .map((item) => {
          const product = productMap.get(item.productId);

          if (!product) return null;

          return {
            ...product,
            searchScore: item.score,
            searchReason: item.reason,
          };
        })
        .filter(Boolean);

      return res.status(200).json({
        success: true,
        mode: "semantic",
        query,
        count: rankedProducts.length,
        products: rankedProducts,
        appliedFilters: aiResult.appliedFilters || {},
      });
    } catch (aiError) {
      console.error(
        "Semantic search unavailable. Using keyword fallback:",
        aiError.message
      );

      const fallbackProducts = getKeywordFallback(
        products,
        query,
        limit
      );

      return res.status(200).json({
        success: true,
        mode: "keyword_fallback",
        query,
        count: fallbackProducts.length,
        products: fallbackProducts,
        appliedFilters: {
          category: category === "All" ? null : category,
        },
      });
    }
  } catch (error) {
    next(error);
  }
});

module.exports = router;
