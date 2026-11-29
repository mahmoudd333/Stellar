const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

async function authRequest(endpoint, options = {}) {
  if (!API_BASE_URL) {
    throw new Error("The API base URL is not configured.");
  }

  const { headers, ...rest } = options;

  const response = await fetch(`${API_BASE_URL}/auth/${endpoint}`, {
    ...rest,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    const error = new Error(data.message || "Authentication failed.");
    error.status = response.status;
    throw error;
  }

  return data;
}

export async function getProducts({
  search = "",
  category = "All",
  signal,
} = {}) {
  if (!API_BASE_URL) {
    throw new Error("The API base URL is not configured.");
  }
  
  const params = new URLSearchParams();

  if (search.trim()) {
    params.set("search", search.trim());
  }

  if (category !== "All") {
    params.set("category", category);
  }

  const queryString = params.toString();

  const url = queryString
    ? `${API_BASE_URL}/products?${queryString}`
    : `${API_BASE_URL}/products`;

  const response = await fetch(url, { signal });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Failed to retrieve products.");
  }

  return data.products;
}
   
export async function getProductById(productId) {
  if (!API_BASE_URL) {
    throw new Error("The API base URL is not configured.");
  }

  const response = await fetch(
    `${API_BASE_URL}/products/${encodeURIComponent(productId)}`
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to load product details.");
  }

  return data.product;
}
 
export async function registerUser(userData) {
  return authRequest("register", {
    method: "POST",
    body: JSON.stringify(userData),
  });
}

export async function loginUser(credentials) {
  return authRequest("login", {
    method: "POST",
    body: JSON.stringify(credentials),
  });
}

export async function getCurrentUser() {
  try {
    const data = await authRequest("me", {
      method: "GET",
    });

    return data.user;
  } catch (error) {
    if (error.status === 401) {
      return null;
    }

    throw error;
  }
}

export async function logoutUser() {
  return authRequest("logout", {
    method: "POST",
  });
}

async function cartRequest(endpoint = "", options = {}) {
  if (!API_BASE_URL) {
    throw new Error("The API base URL is not configured.");
  }

  const { headers, ...rest } = options;

  const response = await fetch(`${API_BASE_URL}/cart${endpoint}`, {
    ...rest,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    const error = new Error(data.message || "Cart request failed.");
    error.status = response.status;
    throw error;
  }

  return data.cart;
}

export async function getCart() {
  return cartRequest();
}

export async function addCartItem(productId, quantity = 1) {
  return cartRequest("/items", {
    method: "POST",
    body: JSON.stringify({ productId, quantity }),
  });
}

export async function updateCartItem(productId, quantity) {
  return cartRequest(`/items/${productId}`, {
    method: "PATCH",
    body: JSON.stringify({ quantity }),
  });
}

export async function removeCartItem(productId) {
  return cartRequest(`/items/${productId}`, {
    method: "DELETE",
  });
}

export async function clearCart() {
  return cartRequest("", {
    method: "DELETE",
  });
}

export async function mergeGuestCart(items) {
  return cartRequest("/merge", {
    method: "POST",
    body: JSON.stringify({ items }),
  });
}

async function orderRequest(endpoint = "", options = {}) {
  if (!API_BASE_URL) {
    throw new Error("The API base URL is not configured.");
  }

  const { headers, ...rest } = options;

  const response = await fetch(`${API_BASE_URL}/orders${endpoint}`, {
    ...rest,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    const error = new Error(data.message || "Order request failed.");
    error.status = response.status;
    throw error;
  }

  return data;
}

export async function createOrder(orderData) {
  const data = await orderRequest("", {
    method: "POST",
    body: JSON.stringify(orderData),
  });

  return data.order;
}

export async function getMyOrders() {
  const data = await orderRequest("/my-orders", {
    method: "GET",
  });

  return data.orders;
}

export async function sendBehaviorEvent(eventData) {
  if (!API_BASE_URL) {
    throw new Error("The API base URL is not configured.");
  }

  const response = await fetch(`${API_BASE_URL}/behavior`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(eventData),
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to record behavior event.");
  }

  return data;
}

export async function getRecommendations({ limit = 8, signal } = {}) {
  if (!API_BASE_URL) {
    throw new Error("The API base URL is not configured.");
  }

  const params = new URLSearchParams({
    limit: String(limit),
  });

  const response = await fetch(
    `${API_BASE_URL}/recommendations?${params.toString()}`,
    {
      method: "GET",
      credentials: "include",
      signal,
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    const error = new Error(
      data.message || "Unable to load recommendations."
    );
    error.status = response.status;
    throw error;
  }

  return data;
}

export async function searchProductsSemantically({
  query,
  category = "All",
  limit = 24,
  signal,
}) {
  if (!API_BASE_URL) {
    throw new Error("The API base URL is not configured.");
  }

  const response = await fetch(`${API_BASE_URL}/search/semantic`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      query,
      category,
      limit,
    }),
    signal,
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Semantic search failed.");
  }

  return data;
}

export async function getAdminAnalytics({
  days = 30,
  signal,
} = {}) {
  if (!API_BASE_URL) {
    throw new Error("The API base URL is not configured.");
  }

  const params = new URLSearchParams({
    days: String(days),
  });

  const response = await fetch(
    `${API_BASE_URL}/admin/analytics?${params.toString()}`,
    {
      method: "GET",
      credentials: "include",
      signal,
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    const error = new Error(
      data.message || "Unable to retrieve admin analytics."
    );

    error.status = response.status;
    throw error;
  }

  return data;
}



