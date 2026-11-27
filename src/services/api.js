/**
 * AmarFoshol API Client Service
 * Centralized async helper for backend communication with error handling and response parsing.
 */

// Use relative URL when in browser so Vite proxy (/api -> backend) or production same-origin handles it
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

/**
 * Standard request wrapper with error handling and credentials inclusion
 * @param {string} endpoint - API path (e.g. '/api/products/get.php')
 * @param {object} options - Fetch options
 * @returns {Promise<any>}
 */
export async function apiRequest(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  const defaultHeaders = {
    Accept: 'application/json',
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
  };

  const config = {
    credentials: 'include', // Include session cookies for authenticated requests
    ...options,
    headers: {
      ...defaultHeaders,
      ...options.headers,
    },
  };

  const response = await fetch(url, config);

  let data;
  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    data = await response.json();
  } else {
    const text = await response.text();
    throw new Error(text || `Request failed with status ${response.status}`);
  }

  if (!response.ok || (data && data.success === false)) {
    const message = (data && data.message) || `HTTP error! Status: ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

/**
 * Fetch all categories from backend MySQL
 * @returns {Promise<Array>}
 */
export async function fetchCategories() {
  const response = await apiRequest('/api/categories/get.php');
  return response.data || [];
}

/**
 * Fetch products from backend MySQL with optional category, search, and sort filters
 * @param {object} params - { category, search, sort }
 * @returns {Promise<{ products: Array, count: number, filters: object }>}
 */
export async function fetchProducts({ category = 'All', search = '', sort = 'default' } = {}) {
  const queryParams = new URLSearchParams();

  if (category && category !== 'All') {
    queryParams.append('category', category);
  }
  if (search && search.trim() !== '') {
    queryParams.append('search', search.trim());
  }
  if (sort && sort !== 'default') {
    queryParams.append('sort', sort);
  }

  const queryString = queryParams.toString();
  const endpoint = `/api/products/get.php${queryString ? `?${queryString}` : ''}`;

  const response = await apiRequest(endpoint);
  return {
    products: response.data || [],
    count: response.count || 0,
    filters: response.filters || {},
  };
}

/**
 * Register a new user (farmer or buyer)
 * @param {object} userData - { fullName, email, phone, password, confirmPassword, role, district }
 * @returns {Promise<object>}
 */
export async function registerUser(userData) {
  const response = await apiRequest('/api/auth/register.php', {
    method: 'POST',
    body: JSON.stringify(userData),
  });
  return response.data;
}

/**
 * Log in a user with email/phone and password
 * @param {object} credentials - { emailOrPhone, password }
 * @returns {Promise<object>}
 */
export async function loginUser(credentials) {
  const response = await apiRequest('/api/auth/login.php', {
    method: 'POST',
    body: JSON.stringify(credentials),
  });
  return response.data;
}

/**
 * Log out the current user and destroy server session
 * @returns {Promise<object>}
 */
export async function logoutUser() {
  return await apiRequest('/api/auth/logout.php', {
    method: 'POST',
  });
}

/**
 * Fetch current authenticated user profile from session
 * @returns {Promise<object|null>}
 */
export async function fetchCurrentUser() {
  try {
    const response = await apiRequest('/api/auth/me.php', {
      method: 'GET',
    });
    return response.data || null;
  } catch (err) {
    if (err.status === 401) {
      return null;
    }
    throw err;
  }
}

/* =========================================================================
   Farmer Dashboard API Services
   ========================================================================= */

/**
 * Fetch live statistics for the authenticated farmer
 * @returns {Promise<object>}
 */
export async function fetchFarmerStats() {
  const response = await apiRequest('/api/farmer/stats.php');
  return response.data || {};
}

/**
 * Fetch products owned by the authenticated farmer
 * @param {object} params - { search, category }
 * @returns {Promise<Array>}
 */
export async function fetchFarmerProducts({ search = '', category = '' } = {}) {
  const queryParams = new URLSearchParams();
  if (search && search.trim() !== '') {
    queryParams.append('search', search.trim());
  }
  if (category && category !== 'All') {
    queryParams.append('category', category);
  }
  const queryString = queryParams.toString();
  const endpoint = `/api/farmer/products/get.php${queryString ? `?${queryString}` : ''}`;
  const response = await apiRequest(endpoint);
  return response.data || [];
}

/**
 * Create a new product for the authenticated farmer
 * @param {object} productData
 * @returns {Promise<object>}
 */
export async function createFarmerProduct(productData) {
  const response = await apiRequest('/api/farmer/products/create.php', {
    method: 'POST',
    body: JSON.stringify(productData),
  });
  return response.data;
}

/**
 * Update an existing product owned by the authenticated farmer
 * @param {object} productData
 * @returns {Promise<object>}
 */
export async function updateFarmerProduct(productData) {
  const response = await apiRequest('/api/farmer/products/update.php', {
    method: 'POST',
    body: JSON.stringify(productData),
  });
  return response.data;
}

/**
 * Delete a product owned by the authenticated farmer
 * @param {number} productId
 * @returns {Promise<object>}
 */
export async function deleteFarmerProduct(productId) {
  const response = await apiRequest('/api/farmer/products/delete.php', {
    method: 'POST',
    body: JSON.stringify({ id: productId }),
  });
  return response.data;
}

/**
 * Fetch orders received by the authenticated farmer
 * @param {object} params - { status }
 * @returns {Promise<Array>}
 */
export async function fetchFarmerOrders({ status = '' } = {}) {
  const queryParams = new URLSearchParams();
  if (status && status !== 'All') {
    queryParams.append('status', status);
  }
  const queryString = queryParams.toString();
  const endpoint = `/api/farmer/orders/get.php${queryString ? `?${queryString}` : ''}`;
  const response = await apiRequest(endpoint);
  return response.data || [];
}

/**
 * Update the status of an order or order item received by the authenticated farmer
 * @param {object} payload - { orderId, itemId, status }
 * @returns {Promise<object>}
 */
export async function updateFarmerOrderStatus({ orderId, itemId, status }) {
  const response = await apiRequest('/api/farmer/orders/update-status.php', {
    method: 'POST',
    body: JSON.stringify({ orderId, itemId, status }),
  });
  return response.data;
}

/* =========================================================================
   Buyer Dashboard & Order API Services
   ========================================================================= */

/**
 * Fetch live statistics for the authenticated buyer
 * @returns {Promise<object>}
 */
export async function fetchBuyerStats() {
  const response = await apiRequest('/api/buyer/stats.php');
  return response.data || {};
}

/**
 * Fetch orders placed by the authenticated buyer
 * @param {object} params - { status }
 * @returns {Promise<Array>}
 */
export async function fetchBuyerOrders({ status = '' } = {}) {
  const queryParams = new URLSearchParams();
  if (status && status !== 'All') {
    queryParams.append('status', status);
  }
  const queryString = queryParams.toString();
  const endpoint = `/api/buyer/orders/get.php${queryString ? `?${queryString}` : ''}`;
  const response = await apiRequest(endpoint);
  return response.data || [];
}

/**
 * Place a new single or multi-item order
 * @param {object} orderData - { items, productId, quantity, deliveryAddress, district, buyerName, buyerPhone, paymentMethod }
 * @returns {Promise<object>}
 */
export async function placeOrder(orderData) {
  const response = await apiRequest('/api/orders/create.php', {
    method: 'POST',
    body: JSON.stringify(orderData),
  });
  return response.data;
}

/**
 * Alias for placeOrder
 */
export const createOrder = placeOrder;

/**
 * Fetch full itemized details for a single order
 * @param {number|string} orderId
 * @returns {Promise<object>}
 */
export async function fetchOrderDetails(orderId) {
  const response = await apiRequest(`/api/orders/details.php?id=${orderId}`);
  return response.data;
}

/**
 * Cancel an order as a buyer (only permissible when status is 'pending')
 * @param {number|string} orderId
 * @returns {Promise<object>}
 */
export async function cancelBuyerOrder(orderId) {
  const response = await apiRequest('/api/orders/update-status.php', {
    method: 'POST',
    body: JSON.stringify({ orderId, status: 'cancelled' }),
  });
  return response.data;
}

/**
 * Validate cart items against live catalog pricing and stock availability
 * @param {Array<{productId: number, quantity: number}>} items
 * @returns {Promise<object>}
 */
export async function validateCart(items) {
  const response = await apiRequest('/api/cart/validate.php', {
    method: 'POST',
    body: JSON.stringify({ items }),
  });
  return response.data;
}
