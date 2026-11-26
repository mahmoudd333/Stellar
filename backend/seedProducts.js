const dns = require("node:dns");
dns.setServers(["1.1.1.1", "8.8.8.8"]);

require("dotenv").config();

const mongoose = require("mongoose");
const Product = require("./models/Product");

const sampleProducts = [
  {
    name: "Studio Wireless Headphones",
    category: "Electronics",
    description: "Wireless headphones designed for immersive everyday listening and comfortable wear.",
    price: 89.99,
    oldPrice: 119.99,
    rating: 4.8,
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=700",
    badge: "Best Seller",
    stock: 25,
    tags: ["headphones", "wireless", "audio", "music", "technology"],
  },
  {
    name: "Classic Minimal Watch",
    category: "Accessories",
    description: "A timeless minimalist wristwatch for everyday outfits.",
    price: 74.50,
    rating: 4.7,
    image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=700",
    badge: "New",
    stock: 18,
    tags: ["watch", "wristwatch", "accessory", "minimal"],
  },
  {
    name: "Everyday Running Sneakers",
    category: "Fashion",
    description: "Comfortable sneakers suitable for walking, running and everyday use.",
    price: 64.99,
    oldPrice: 79.99,
    rating: 4.9,
    image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=700",
    badge: "Popular",
    stock: 30,
    tags: ["shoes", "sneakers", "running", "sports", "walking"],
  },
  {
    name: "Compact Digital Camera",
    category: "Electronics",
    description: "A compact camera for capturing travel, lifestyle and everyday moments.",
    price: 249.00,
    rating: 4.6,
    image: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=700",
    stock: 10,
    tags: ["camera", "photography", "digital", "travel"],
  },
  {
    name: "Premium Skincare Set",
    category: "Beauty",
    description: "A skincare collection for a simple everyday beauty routine.",
    price: 42.00,
    oldPrice: 55.00,
    rating: 4.8,
    image: "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=700",
    badge: "Sale",
    stock: 40,
    tags: ["skincare", "beauty", "self-care", "cosmetics"],
  },
  {
    name: "Modern Table Lamp",
    category: "Home & Living",
    description: "A contemporary lamp for adding warm lighting to your living space.",
    price: 58.00,
    rating: 4.5,
    image: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=700",
    stock: 15,
    tags: ["lamp", "lighting", "home", "decor"],
  },
  {
    name: "Everyday Backpack",
    category: "Accessories",
    description: "A versatile backpack for commuting, school and everyday essentials.",
    price: 54.99,
    rating: 4.7,
    image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=700",
    stock: 22,
    tags: ["backpack", "bag", "travel", "accessory"],
  },
  {
    name: "Modern Sunglasses",
    category: "Fashion",
    description: "Modern sunglasses designed to complement casual everyday outfits.",
    price: 35.00,
    oldPrice: 45.00,
    rating: 4.6,
    image: "https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=700",
    badge: "Sale",
    stock: 35,
    tags: ["sunglasses", "eyewear", "fashion", "accessory"],
  },
];

async function seedProducts() {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI is missing.");
    }

    await mongoose.connect(process.env.MONGODB_URI);

    const existingCount = await Product.countDocuments();

    if (existingCount > 0) {
      console.log(
        `Database already contains ${existingCount} products. Seeding skipped.`
      );
      return;
    }

    await Product.insertMany(sampleProducts);

    console.log(`${sampleProducts.length} products added successfully.`);
  } catch (error) {
    console.error("Product seeding failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedProducts();
