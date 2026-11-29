const mongoose = require("mongoose");

const behaviorEventSchema = new mongoose.Schema(
  {
    eventType: {
      type: String,
      required: true,
      enum: [
        "product_view",
        "search",
        "add_to_cart",
        "purchase",
        "recommendation_impression",
        "recommendation_click",
      ],
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    sessionId: {
      type: String,
      required: true,
      index: true,
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      default: null,
    },
    searchQuery: {
      type: String,
      default: "",
      maxlength: 200,
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      default: null,
    },
    recommendationMode: {
      type: String,
      enum: ["personalized", "popular"],
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

behaviorEventSchema.index({ user: 1, createdAt: -1 });
behaviorEventSchema.index({ sessionId: 1, createdAt: -1 });
behaviorEventSchema.index({ eventType: 1, createdAt: -1 });

behaviorEventSchema.index({
  eventType: 1,
  recommendationMode: 1,
  createdAt: -1,
});

module.exports = mongoose.model("BehaviorEvent", behaviorEventSchema);
