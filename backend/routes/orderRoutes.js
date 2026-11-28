const express = require("express");
const mongoose = require("mongoose");
const crypto = require("node:crypto");

const Order = require("../models/Order");
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const BehaviorEvent = require("../models/BehaviorEvent");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);

const SHIPPING_FEE = 5;

function validateShippingAddress(address) {
  if (!address || typeof address !== "object") {
    return false;
  }

  const requiredFields = [
    "fullName",
    "phone",
    "addressLine",
    "city",
  ];

  return requiredFields.every(
    (field) =>
      typeof address[field] === "string" &&
      address[field].trim().length > 0
  );
}

// POST /api/orders
router.post("/", async (req, res, next) => {
  if (!validateShippingAddress(req.body.shippingAddress)) {
    return res.status(400).json({
      success: false,
      message: "Please complete all required delivery details.",
    });
  }

  const address = req.body.shippingAddress;

  if (
    address.fullName.trim().length > 80 ||
    address.phone.trim().length > 30 ||
    address.addressLine.trim().length > 200 ||
    address.city.trim().length > 80 ||
    (address.postalCode || "").length > 20
  ) {
    return res.status(400).json({
      success: false,
      message: "One or more delivery details are too long.",
    });
  }

  if (req.body.paymentMethod && req.body.paymentMethod !== "cash_on_delivery") {
    return res.status(400).json({
      success: false,
      message: "The selected payment method is not supported.",
    });
  }

  const session = await mongoose.startSession();

  try {
    let createdOrder;

    await session.withTransaction(async () => {
      const cart = await Cart.findOne({
        user: req.user._id,
      })
        .session(session)
        .populate("items.product");

      if (!cart || cart.items.length === 0) {
        const error = new Error("Your cart is empty.");
        error.status = 400;
        throw error;
      }

      const orderItems = [];
      let subtotal = 0;

      for (const item of cart.items) {
        const product = item.product;

        if (!product) {
          const error = new Error(
            "A product in your cart is no longer available."
          );
          error.status = 409;
          throw error;
        }

        if (product.stock < item.quantity) {
          const error = new Error(
            `${product.name} does not have enough stock available.`
          );
          error.status = 409;
          throw error;
        }

        const stockUpdate = await Product.updateOne(
          {
            _id: product._id,
            stock: { $gte: item.quantity },
          },
          {
            $inc: { stock: -item.quantity },
          },
          { session }
        );

        if (stockUpdate.modifiedCount !== 1) {
          const error = new Error(
            `${product.name} is no longer available in the requested quantity.`
          );
          error.status = 409;
          throw error;
        }

        const lineTotal = product.price * item.quantity;

        orderItems.push({
          product: product._id,
          name: product.name,
          image: product.image,
          price: product.price,
          quantity: item.quantity,
          lineTotal,
        });

        subtotal += lineTotal;
      }

      const total = subtotal + SHIPPING_FEE;

      const orderNumber =
        "STL-" + crypto.randomBytes(4).toString("hex").toUpperCase();

      const orders = await Order.create(
        [
          {
            orderNumber,
            user: req.user._id,
            items: orderItems,
            shippingAddress: {
              fullName: address.fullName.trim(),
              phone: address.phone.trim(),
              addressLine: address.addressLine.trim(),
              city: address.city.trim(),
              postalCode: (address.postalCode || "").trim(),
            },
            paymentMethod: "cash_on_delivery",
            paymentStatus: "pending",
            orderStatus: "processing",
            subtotal,
            shippingFee: SHIPPING_FEE,
            total,
          },
        ],
        { session }
      );

          createdOrder = orders[0];


    const purchaseEvents = orderItems.map((item) => ({
    eventType: "purchase",
    user: req.user._id,
    sessionId: "account-purchase",
    product: item.product,
    order: createdOrder._id,
    }));

        await BehaviorEvent.create(purchaseEvents, { session });


       cart.items = [];
       await cart.save({ session });
    });

    return res.status(201).json({
      success: true,
      message: "Your order has been placed successfully.",
      order: createdOrder,
    });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({
        success: false,
        message: error.message,
      });
    }

    next(error);
  } finally {
    await session.endSession();
  }
});

// GET /api/orders/my-orders
router.get("/my-orders", async (req, res, next) => {
  try {
    const orders = await Order.find({
      user: req.user._id,
    })
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      orders,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
