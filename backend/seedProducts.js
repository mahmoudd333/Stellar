const dns = require("node:dns");
dns.setServers(["1.1.1.1", "8.8.8.8"]);

require("dotenv").config();

const mongoose = require("mongoose");
const path = require("node:path");
const fs = require("node:fs");

const Product = require("./models/Product");

const catalogPath = path.join(__dirname, "data", "products.json");

function loadProducts() {
  const fileContent = fs.readFileSync(catalogPath, "utf8");
  const products = JSON.parse(fileContent);

  if (!Array.isArray(products) || products.length === 0) {
    throw new Error("The product catalog must be a non-empty array.");
  }

  const seenProducts = new Set();

  for (const [index, product] of products.entries()) {
    const requiredFields = [
      "name",
      "category",
      "description",
      "price",
      "rating",
      "image",
      "stock",
      "tags",
    ];

    for (const field of requiredFields) {
      if (product[field] === undefined || product[field] === null) {
        throw new Error(
          `Product at position ${index + 1} is missing "${field}".`
        );
      }
    }

    const productKey = `${product.name.trim().toLowerCase()}::${product.category
      .trim()
      .toLowerCase()}`;

    if (seenProducts.has(productKey)) {
      throw new Error(`Duplicate product in catalog: ${product.name}`);
    }

    seenProducts.add(productKey);
  }

  return products;
}

async function seedProducts() {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI is missing from backend/.env.");
    }

    const products = loadProducts();

    await mongoose.connect(process.env.MONGODB_URI);

    const operations = products.map((product) => ({
      updateOne: {
        filter: {
          name: product.name,
          category: product.category,
        },
        update: {
          $set: product,
        },
        upsert: true,
      },
    }));

    const result = await Product.bulkWrite(operations, {
      ordered: false,
    });

    console.log("Product catalog seeded successfully.");
    console.log(`Products in catalog file: ${products.length}`);
    console.log(`New products added: ${result.upsertedCount}`);
    console.log(`Existing products updated: ${result.modifiedCount}`);
    console.log(`Products matched: ${result.matchedCount}`);
  } catch (error) {
    console.error("Product seeding failed:", error.message);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
}

seedProducts();