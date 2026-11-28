const CART_STORAGE_KEY = "stellar_guest_cart";

export function getGuestCart() {
  try {
    const savedCart = localStorage.getItem(CART_STORAGE_KEY);
    const parsedCart = savedCart ? JSON.parse(savedCart) : [];

    return Array.isArray(parsedCart) ? parsedCart : [];
  } catch {
    return [];
  }
}

export function saveGuestCart(items) {
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
}

export function clearGuestCart() {
  localStorage.removeItem(CART_STORAGE_KEY);
}

export function addGuestCartItem(product, quantity = 1) {
  const cart = getGuestCart();
  const existingItem = cart.find(
    (item) => item.productId === product._id
  );

  const currentQuantity = existingItem?.quantity || 0;
  const availableStock = Number(product.stock) || 0;
  const nextQuantity = Math.min(currentQuantity + quantity, availableStock, 99);

  if (availableStock < 1) {
    throw new Error("This product is currently out of stock.");
  }

  if (nextQuantity <= currentQuantity) {
    throw new Error("The maximum available quantity is already in your cart.");
  }

  if (existingItem) {
    existingItem.quantity = nextQuantity;
  } else {
    cart.push({
      productId: product._id,
      quantity: nextQuantity,
    });
  }

  saveGuestCart(cart);
  return cart;
}

export function updateGuestCartItem(product, quantity) {
  const cart = getGuestCart();

  if (quantity > product.stock) {
    throw new Error("The requested quantity is not available.");
  }

  const updatedCart = cart.map((item) =>
    item.productId === product._id
      ? { ...item, quantity }
      : item
  );

  saveGuestCart(updatedCart);
  return updatedCart;
}

export function removeGuestCartItem(productId) {
  const cart = getGuestCart().filter(
    (item) => item.productId !== productId
  );

  saveGuestCart(cart);
  return cart;
}
