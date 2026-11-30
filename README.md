# Stellar – AI-Powered Smart E-Commerce Platform

Stellar is an AI-powered e-commerce platform designed to provide customers with a smarter and more personalized online shopping experience. Customers can explore products across multiple categories, search using natural language, manage their shopping carts, and receive personalized product recommendations based on their browsing and purchase behavior.

The platform uses an AI recommendation service and semantic search to help customers discover relevant products. Administrators can access an analytics dashboard to monitor recommendation performance and customer behavior.

## Features

### Customer Shopping Experience

- Browse a product catalog containing multiple product categories.
- View detailed product information.
- Search for products using natural-language queries.
- Add products to the shopping cart.
- Complete the checkout process.
- Secure customer registration and login.
- Track customer behavior, including product views, searches, cart additions, and purchases.

### AI-Powered Recommendations

- Personalized product recommendations based on customer behavior and purchase history.
- Popular product recommendations for customers without sufficient behavioral data.
- AI-powered product ranking based on customer interests.
- Recommendation updates as customers interact with products.
- Recommendation click tracking to measure customer engagement.

### AI Semantic Search

- Search for products using natural-language descriptions.
- Understand search intent beyond exact keyword matching.
- Match products based on relevant attributes and descriptions.
- Return relevant products for queries such as "blue shirt for summer under 3000".

### Admin Dashboard

- Secure administrator access.
- View recommendation performance analytics.
- Monitor personalized and popular recommendations.
- Track recommendation clicks and attributed purchases.
- View recommendation conversion rates.
- Identify top-performing products based on customer interactions.

## Architecture Diagram

Stellar consists of a React frontend, a Node.js backend, and a separate Python AI service responsible for recommendation processing.


                         STELLAR
                            |
                   React + Vite Frontend
                            |
              +-------------+-------------+
              |                           |
       CUSTOMER FEATURES             ADMIN FEATURES
              |                           |
       Product Catalog              Admin Dashboard
       Product Details              Recommendation Analytics
       Natural-Language Search      Performance Metrics
       Shopping Cart
       Checkout
       AI Recommendations
       Customer Authentication
              |                           |
              +-------------+-------------+
                            |
                   Node.js + Express API
                            |
              +-------------+-------------+
              |                           |
       CUSTOMER SERVICES             ADMIN SERVICES
              |                           |
       Authentication               Admin Authentication
       Product Management            Analytics
       Cart and Checkout
       Behavior Tracking
       Recommendation API
       Semantic Search API
              |                           |
              +-------------+-------------+
                            |
                      MongoDB Atlas
                            |
                 +----------+----------+
                 |                     |
           Customer Data          Product Data
           Orders                 Behavior Events
           Cart Data              Recommendation Data
                 |
                 |
          Python FastAPI AI Service
                 |
          +------+------+
          |             |
    Recommendation   Product Ranking
       Engine           Logic
          |
     Personalized and
     Popular Recommendations


## Technologies Used

- **Frontend:** React, Vite, JavaScript, CSS
- **Backend:** Node.js, Express.js
- **Database:** MongoDB Atlas, Mongoose
- **AI Service:** Python, FastAPI
- **AI Recommendations:** Behavioral data analysis and personalized product ranking
- **Search:** Natural-language semantic product search
- **Authentication:** JWT-based authentication and secure cookies
- **Deployment:** Vercel (Frontend), Render (Backend and AI Service), MongoDB Atlas (Database)

## AI Recommendation Workflow

1. Customers interact with products by viewing product details, searching, adding items to their cart, and making purchases.
2. The backend records these interactions as customer behavior events.
3. Customer behavior and purchase history are used to build a personalized understanding of customer interests.
4. When a customer requests recommendations, the backend retrieves relevant behavioral data.
5. The backend communicates with the Python FastAPI AI service.
6. The AI service processes customer behavior and ranks suitable products.
7. The backend returns the recommended products to the frontend.
8. If insufficient customer behavior is available, Stellar displays popular product recommendations instead.
9. Recommendation clicks and attributed purchases are tracked for performance analysis.

## Semantic Search Workflow

1. A customer enters a natural-language product search query.
2. The frontend sends the search request to the backend.
3. The backend processes the query and evaluates its meaning and relevant product attributes.
4. Products are matched based on semantic relevance rather than relying exclusively on exact keyword matches.
5. The backend returns relevant products to the frontend.
6. The customer can open product details and continue shopping.

## Testing Guide

The following steps explain how to test Stellar's main features and verify that the customer experience, AI services, and administrator functionality work correctly.

### 1. Test Customer Registration and Authentication

1. Open Stellar in your browser.
2. Create a new customer account using valid registration details.
3. Verify that the account is successfully created.
4. Sign out and attempt to log in using the registered credentials.
5. Try logging in with incorrect credentials to verify that access is rejected.

### 2. Test Product Catalog and Product Details

1. Sign in using a customer account.
2. Open the product catalog.
3. Verify that products from different categories are displayed correctly.
4. Navigate through the available product categories.
5. Open individual product cards to access their product detail pages.

### 3. Test Natural-Language Semantic Search

1. Enter a natural-language query into the search bar.
2. Press Enter to submit the search.
3. Verify that the page navigates to the products section.
4. Check whether the returned products are relevant to the search query.
5. Try different descriptions, product categories, and attributes.
6. Verify that semantic matching works beyond exact keyword searches.
7. Test a query that has no relevant matching products and verify that the application handles the result appropriately.

### 4. Test Shopping Cart and Checkout

1. Add one or more products to the shopping cart.
2. Open the cart and verify that the correct products and prices are displayed.
3. Increase and decrease product quantities.
4. Remove products from the cart.
5. Verify that the cart total updates correctly.
6. Proceed to checkout.
7. Complete the checkout process.
8. Confirm that the cart is updated after a successful purchase.

### 5. Test AI-Powered Product Recommendations

1. Sign in using a customer account.
2. Browse the product catalog and open several product detail pages.
3. Add products to the shopping cart.
4. Complete a purchase to generate customer behavior and purchase history.
5. Navigate to the Top Picks section.
6. Verify that personalized recommendations are displayed based on the customer's interactions.
7. Interact with additional products and check whether recommendations update accordingly.
8. Test with a new customer account to verify that popular recommendations are displayed when insufficient behavioral data is available.
9. Verify that the recommendation service continues working correctly after refreshing the page.

### 6. Test Administrator Access and Analytics

1. Sign in using the administrator credentials given.
2. Open the Analytics section.
3. Verify that recommendation performance metrics are displayed.
4. Check personalized and popular recommendation performance.
5. Verify that recommendation clicks and attributed purchases are reflected in the analytics.
6. Check the top-performing products and recommendation conversion rates.
7. Generate additional customer interactions and purchases, then verify that the analytics reflect the new activity.
