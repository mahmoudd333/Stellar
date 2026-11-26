const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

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
