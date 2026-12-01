/**
 * SkyB Frontend API Client
 * Centralizes all communication with the FastAPI backend.
 * Automatically wraps authentication headers and unwraps the { data, error } envelope.
 */

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "http://127.0.0.1:8000";

export class ApiError extends Error {
  constructor(public message: string, public status: number = 400) {
    super(message);
    this.name = "ApiError";
  }
}

export function getToken(): string | null {
  if (typeof window !== "undefined") {
    return localStorage.getItem("skyb_token");
  }
  return null;
}

export function setToken(token: string): void {
  if (typeof window !== "undefined") {
    localStorage.setItem("skyb_token", token);
    window.dispatchEvent(new Event("skyb_auth_change"));
  }
}

export function removeToken(): void {
  if (typeof window !== "undefined") {
    localStorage.removeItem("skyb_token");
    localStorage.removeItem("skyb_user");
    window.dispatchEvent(new Event("skyb_auth_change"));
  }
}

export function logout(): void {
  removeToken();
}

export function getCurrentStoredUser(): any | null {
  if (typeof window !== "undefined") {
    const raw = localStorage.getItem("skyb_user");
    return raw ? JSON.parse(raw) : null;
  }
  return null;
}

export function setStoredUser(user: any): void {
  if (typeof window !== "undefined") {
    localStorage.setItem("skyb_user", JSON.stringify(user));
  }
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  const token = getToken();

  const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  if (token) {
    (headers as Record<string, string>)["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  const json = await response.json().catch(() => null);

  if (!response.ok || (json && json.error)) {
    const errorMsg = json?.error || `Request failed with status ${response.status}`;
    throw new ApiError(errorMsg, response.status);
  }

  return json?.data as T;
}

export const api = {
  // Auth
  async register(name: string, email: string, password: string) {
    const data = await request<{ user: any; token: string }>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    });
    setToken(data.token);
    setStoredUser(data.user);
    return data;
  },

  async login(email: string, password: string) {
    const data = await request<{ user: any; token: string }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    setToken(data.token);
    setStoredUser(data.user);
    return data;
  },

  async getMe() {
    return request<any>("/auth/me");
  },

  logout() {
    removeToken();
  },

  // Products
  async getProducts(params: {
    category?: number;
    category_ids?: string;
    gender?: string;
    subcategory?: string;
    age_group?: string;
    age_min_months?: number;
    age_max_months?: number;
    search?: string;
    q?: string;
    sort?: string;
    min_price?: number;
    max_price?: number;
    min_rating?: number;
    min_discount?: number;
    safety?: string;
    in_stock?: boolean;
    skip?: number;
    limit?: number;
  } = {}) {
    const query = new URLSearchParams();
    if (params.category) query.append("category_ids", params.category.toString());
    if (params.category_ids) query.append("category_ids", params.category_ids);
    if (params.gender) query.append("gender", params.gender);
    if (params.subcategory) query.append("subcategory", params.subcategory);
    if (params.age_group) query.append("age_group", params.age_group);
    if (params.age_min_months !== undefined) query.append("age_min_months", params.age_min_months.toString());
    if (params.age_max_months !== undefined) query.append("age_max_months", params.age_max_months.toString());
    if (params.search) query.append("q", params.search);
    if (params.q) query.append("q", params.q);
    if (params.sort) query.append("sort", params.sort);
    if (params.min_price !== undefined) query.append("min_price", params.min_price.toString());
    if (params.max_price !== undefined) query.append("max_price", params.max_price.toString());
    if (params.min_rating !== undefined) query.append("min_rating", params.min_rating.toString());
    if (params.min_discount !== undefined) query.append("min_discount", params.min_discount.toString());
    if (params.safety) query.append("safety", params.safety);
    if (params.in_stock !== undefined) query.append("in_stock", params.in_stock.toString());
    if (params.skip !== undefined) query.append("skip", params.skip.toString());
    if (params.limit !== undefined) query.append("limit", params.limit.toString());

    const qs = query.toString() ? `?${query.toString()}` : "";
    return request<any[]>(`/products${qs}`);
  },

  async getProductsWithMeta(params: Record<string, any> = {}) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== "") {
        query.append(key, String(val));
      }
    });
    const qs = query.toString() ? `?${query.toString()}` : "";
    const url = `${API_BASE_URL}/products${qs}`;
    const token = getToken();
    const headers: HeadersInit = { "Content-Type": "application/json" };
    if (token) (headers as any)["Authorization"] = `Bearer ${token}`;
    const response = await fetch(url, { headers });
    const json = await response.json();
    return {
      data: json.data || [],
      meta: json.meta || { total: 0, skip: 0, limit: 24 },
    };
  },

  async getProduct(id: number) {
    return request<any>(`/products/${id}`);
  },

  async createProduct(data: any) {
    return request<any>("/products", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async updateProduct(id: number, data: any) {
    return request<any>(`/products/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },

  async deleteProduct(id: number) {
    return request<any>(`/products/${id}`, { method: "DELETE" });
  },

  // Categories
  async getCategories() {
    return request<{ id: number; name: string }[]>("/categories");
  },

  async createCategory(name: string) {
    return request<any>("/categories", {
      method: "POST",
      body: JSON.stringify({ name }),
    });
  },

  // Visual Camera Search
  async visualSearch(payload: { filename: string; content_type: string; image_base64: string }) {
    return request<{ keywords: string; detected_category: string; source: string }>(
      "/api/products/visual-search",
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    );
  },

  // Reviews
  async getReviews(productId: number) {
    return request<any[]>(`/api/products/${productId}/reviews`);
  },

  async createReview(productId: number, rating: number, comment: string) {
    return request<any>(`/api/products/${productId}/reviews`, {
      method: "POST",
      body: JSON.stringify({ rating, comment }),
    });
  },

  // Cart
  async getCart() {
    return request<{
      items: any[];
      total_amount: number;
      non_bargained_subtotal: number;
      bargained_subtotal: number;
    }>("/cart");
  },

  async addToCart(productId: number, quantity: number = 1) {
    return request<any>("/cart/add", {
      method: "POST",
      body: JSON.stringify({ product_id: productId, quantity }),
    });
  },

  async updateCartItem(itemId: number, quantity: number) {
    return request<any>(`/cart/${itemId}`, {
      method: "PUT",
      body: JSON.stringify({ quantity }),
    });
  },

  async deleteCartItem(itemId: number) {
    return request<any>(`/cart/${itemId}`, { method: "DELETE" });
  },

  // Wishlist
  async getWishlist() {
    return request<any[]>("/wishlist");
  },

  async addToWishlist(productId: number, watchPrice?: number) {
    return request<any>("/wishlist/add", {
      method: "POST",
      body: JSON.stringify({ product_id: productId, watch_price: watchPrice }),
    });
  },

  async deleteWishlistItem(itemId: number) {
    return request<any>(`/wishlist/${itemId}`, { method: "DELETE" });
  },

  // Bargain Assistant
  async startBargain(productId: number) {
    return request<{
      session_id: number;
      product_id: number;
      product_name: string;
      original_price: number;
      status: string;
    }>("/bargain/start", {
      method: "POST",
      body: JSON.stringify({ product_id: productId }),
    });
  },

  async submitBargainOffer(sessionId: number, offerPrice: number) {
    return request<{
      counter_price: number;
      message: string;
      round_number: number;
      status: string;
      is_final_round: boolean;
    }>("/bargain/offer", {
      method: "POST",
      body: JSON.stringify({ session_id: sessionId, offer_price: offerPrice }),
    });
  },

  async acceptBargain(sessionId: number) {
    return request<{
      session_id: number;
      final_price: number;
      status: string;
      cart_item_id: number;
      is_bargained: boolean;
    }>("/bargain/accept", {
      method: "POST",
      body: JSON.stringify({ session_id: sessionId }),
    });
  },

  // Checkout & Orders
  async checkout(deliveryAddress: string) {
    return request<any>("/checkout", {
      method: "POST",
      body: JSON.stringify({ delivery_address: deliveryAddress }),
    });
  },

  async mockPay(orderId: number, simulateFailure: boolean = false) {
    return request<{
      order_id: number;
      status: string;
      payment_successful: boolean;
      message: string;
    }>("/orders/mock-pay", {
      method: "POST",
      body: JSON.stringify({ order_id: orderId, simulate_failure: simulateFailure }),
    });
  },

  async getOrders() {
    return request<any[]>("/orders");
  },

  async getOrder(id: number) {
    return request<any>(`/orders/${id}`);
  },

  // AI Feature Endpoints
  async getSafetyBadge(productId: number) {
    return request<any>(`/products/${productId}/safety-badge`);
  },

  async getSubstitutes(productId: number) {
    return request<any[]>(`/products/${productId}/substitutes`);
  },

  async getSizeSuggestion(childId: number) {
    return request<any>(`/children/${childId}/size-suggestion`);
  },

  async getReorderPredictions(userId: number) {
    return request<any[]>(`/users/${userId}/reorder-predictions`);
  },

  async getBundleSuggestions(productId: number) {
    return request<any[]>(`/products/${productId}/bundle-suggestions`);
  },

  // Children
  async getChildren() {
    return request<any[]>("/children");
  },

  async createChild(data: { name?: string; birth_date: string; height_cm?: number; weight_kg?: number }) {
    return request<any>("/children", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async updateChild(id: number, data: { name?: string; birth_date?: string; height_cm?: number; weight_kg?: number }) {
    return request<any>(`/children/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },

  // Admin
  async getAdminDashboard() {
    return request<any>("/admin/dashboard");
  },

  async getAdminChartData(days: number = 14) {
    return request<any[]>(`/admin/chart-data?days=${days}`);
  },

  async getAdminOrders(status?: string) {
    const qs = status ? `?status=${status}` : "";
    return request<any[]>(`/admin/orders${qs}`);
  },

  async updateOrderStatus(orderId: number, newStatus: string) {
    return request<any>(`/admin/orders/${orderId}/status`, {
      method: "PUT",
      body: JSON.stringify({ status: newStatus }),
    });
  },

  async getAdminCustomers() {
    return request<any[]>("/admin/customers");
  },

  async uploadAdminProductImage(payload: { content_type: string; image_base64: string }) {
    return request<{ original_url: string }>("/admin/products/upload-image", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  async getAdminImageSuggestions(payload: {
    original_url: string;
    product_name?: string;
    description?: string;
  }) {
    return request<{
      suggestions: { id: number; style_name: string; caption: string; image_url: string }[];
    }>("/admin/products/ai-image-suggestions", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  async getAdminProductAutofill(payload: {
    product_name: string;
    age_group?: string;
    price: number;
  }) {
    return request<{
      description: string;
      safety_score: "Good" | "Medium" | "Low";
      safety_tags: string[];
      safety_summary: string;
      recommended_min_floor: number;
      floor_rationale: string;
    }>("/admin/products/ai-autofill", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  async getAdminGrowthInsights() {
    return request<{
      insights: {
        id: string;
        title: string;
        metric: string;
        action: string;
        cta_label: string;
        cta_href: string;
      }[];
    }>("/admin/products/ai-growth-insights");
  },

  async getCoupons() {
    return request<any[]>("/coupons");
  },

  async createCoupon(data: any) {
    return request<any>("/coupons", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async updateCoupon(id: number, data: any) {
    return request<any>(`/coupons/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },
};
