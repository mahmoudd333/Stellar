const dns = require("node:dns");
dns.setServers(["1.1.1.1", "8.8.8.8"]);

require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const helmet = require("helmet");

const productRoutes = require("./routes/productRoutes");

const app = express();

app.use(helmet());
app.use(express.json());

const allowedOrigins = (process.env.CLIENT_ORIGINS || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Origin not allowed by CORS"));
    },
  })
);

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Stellar backend is running.",
    database:
      mongoose.connection.readyState === 1 ? "connected" : "disconnected",
  });
});

app.use("/api/products", productRoutes);

// Handle unknown routes.
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found.",
  });
});

// Central error handler.
app.use((error, req, res, next) => {
  console.error(error);

  if (res.headersSent) {
    return next(error);
  }

  res.status(error.message === "Origin not allowed by CORS" ? 403 : 500).json({
    success: false,
    message:
      error.message === "Origin not allowed by CORS"
        ? "This origin is not allowed."
        : "An internal server error occurred.",
  });
});

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI is missing from the environment.");
    }

    await mongoose.connect(process.env.MONGODB_URI);

    console.log("Connected to MongoDB successfully.");

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Stellar backend running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start Stellar backend:", error.message);
    process.exit(1);
  }
}

startServer();
