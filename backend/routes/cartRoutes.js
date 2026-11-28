const express = require("express");
const mongoose = require("mongoose");
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);

async function getOrCreateCart(userId) {
  let cart = await Cart.findOne({ user: userId });

  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
  }

  return cart;
}

async function sendCart(res, cart) {
  await cart.populate({
    path: "items.product",
    select: "name category price image stock",
  });

  const items = cart.items
    .filter((item) => item.product)
    .map((item) => ({
      product: item.product,
      quantity: item.quantity,
      lineTotal: item.product.price * item.quantity,
    }));

  const subtotal = items.reduce(
    (total, item) => total + item.lineTotal,
    0
  );

  return res.status(200).json({
    success: true,
    cart: {
      items,
      itemCount: items.reduce((total, item) => total + item.quantity, 0),
      subtotal,
    },
  });
}

// GET /api/cart
router.get("/", async (req, res, next) => {
  try {
    const cart = await getOrCreateCart(req.user._id);
    return sendCart(res, cart);
  } catch (error) {
    next(error);
  }
});

// POST /api/cart/items
router.post("/items", async (req, res, next) => {
  try {
    const { productId, quantity = 1 } = req.body;

    if (
      !mongoose.isValidObjectId(productId) ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 99
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid product and quantity.",
      });
    }

    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    const cart = await getOrCreateCart(req.user._id);
    const existingItem = cart.items.find(
      (item) => item.product.toString() === productId
    );

    const nextQuantity = existingItem
      ? existingItem.quantity + quantity
      : quantity;

    if (nextQuantity > 99 || nextQuantity > product.stock) {
      return res.status(400).json({
        success: false,
        message: "The requested quantity is not available.",
      });
    }

    if (existingItem) {
      existingItem.quantity = nextQuantity;
    } else {
      cart.items.push({ product: productId, quantity });
    }

    await cart.save();
    return sendCart(res, cart);
  } catch (error) {
    next(error);
  }
});

// PATCH /api/cart/items/:productId
router.patch("/items/:productId", async (req, res, next) => {
  try {
    const { productId } = req.params;
    const { quantity } = req.body;

    if (
      !mongoose.isValidObjectId(productId) ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 99
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid quantity.",
      });
    }

    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    if (quantity > product.stock) {
      return res.status(400).json({
        success: false,
        message: "The requested quantity is not available.",
      });
    }

    const cart = await getOrCreateCart(req.user._id);
    const item = cart.items.find(
      (entry) => entry.product.toString() === productId
    );

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "This product is not in your cart.",
      });
    }

    item.quantity = quantity;
    await cart.save();

    return sendCart(res, cart);
  } catch (error) {
    next(error);
  }
});

// DELETE /api/cart/items/:productId
router.delete("/items/:productId", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    const cart = await getOrCreateCart(req.user._id);

    cart.items = cart.items.filter(
      (item) => item.product.toString() !== req.params.productId
    );

    await cart.save();
    return sendCart(res, cart);
  } catch (error) {
    next(error);
  }
});

// DELETE /api/cart
router.delete("/", async (req, res, next) => {
  try {
    const cart = await getOrCreateCart(req.user._id);
    cart.items = [];
    await cart.save();

    return sendCart(res, cart);
  } catch (error) {
    next(error);
  }
});

// POST /api/cart/merge
router.post("/merge", async (req, res, next) => {
  try {
    const guestItems = req.body.items;

    if (!Array.isArray(guestItems) || guestItems.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Invalid cart data.",
      });
    }

    const cart = await getOrCreateCart(req.user._id);

    for (const guestItem of guestItems) {
      const { productId, quantity } = guestItem || {};

      if (
        !mongoose.isValidObjectId(productId) ||
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        quantity > 99
      ) {
        continue;
      }

      const product = await Product.findById(productId);

      if (!product || product.stock < 1) {
        continue;
      }

      const existingItem = cart.items.find(
        (item) => item.product.toString() === productId
      );

      const nextQuantity = existingItem
        ? existingItem.quantity + quantity
        : quantity;

      const safeQuantity = Math.min(nextQuantity, product.stock, 99);

      if (safeQuantity < 1) {
        continue;
      }

      if (existingItem) {
        existingItem.quantity = safeQuantity;
      } else {
        cart.items.push({
          product: productId,
          quantity: safeQuantity,
        });
      }
    }

    await cart.save();
    return sendCart(res, cart);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
