import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { LanguageProvider } from "./context/LanguageContext";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ScrollToTop from "./components/ScrollToTop";
import ProtectedRoute from "./components/ProtectedRoute";
import Home from "./pages/Home";
import Marketplace from "./pages/Marketplace";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import Login from "./pages/Login";
import Register from "./pages/Register";
import FarmerDashboard from "./pages/FarmerDashboard";
import BuyerDashboard from "./pages/BuyerDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import NotFound from "./pages/NotFound";

// Helper component to resolve /dashboard based on current user role
function DashboardRedirect() {
  const { user, isAuthenticated, loading } = useAuth();
  if (loading) return null;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (user?.role === "admin") return <Navigate to="/admin/dashboard" replace />;
  if (user?.role === "farmer") return <Navigate to="/farmer/dashboard" replace />;
  if (user?.role === "buyer") return <Navigate to="/buyer/dashboard" replace />;
  return <Navigate to="/marketplace" replace />;
}

// Root App component managing overall routing, authentication, language context, and shared layouts
export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <CartProvider>
          <BrowserRouter>
            {/* ScrollToTop ensures pages start from the top when navigating */}
            <ScrollToTop />

            {/* Persistent Navigation Bar */}
            <Navbar />

            {/* Main Page Routes */}
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/marketplace" element={<Marketplace />} />
              <Route path="/cart" element={<Cart />} />
              <Route
                path="/checkout"
                element={
                  <ProtectedRoute allowedRoles={["buyer"]}>
                    <Checkout />
                  </ProtectedRoute>
                }
              />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />

              {/* General Dashboard entrypoint */}
              <Route path="/dashboard" element={<DashboardRedirect />} />

              {/* Farmer Protected Dashboard */}
              <Route
                path="/farmer/dashboard"
                element={
                  <ProtectedRoute allowedRoles={["farmer"]}>
                    <FarmerDashboard />
                  </ProtectedRoute>
                }
              />

              {/* Buyer Protected Dashboard */}
              <Route
                path="/buyer/dashboard"
                element={
                  <ProtectedRoute allowedRoles={["buyer"]}>
                    <BuyerDashboard />
                  </ProtectedRoute>
                }
              />

              {/* Admin Protected Dashboard */}
              <Route
                path="/admin/dashboard"
                element={
                  <ProtectedRoute allowedRoles={["admin"]}>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />

              {/* Wildcard * route catches any unmatched URLs and displays 404 */}
              <Route path="*" element={<NotFound />} />
            </Routes>

            {/* Persistent Footer */}
            <Footer />
          </BrowserRouter>
        </CartProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}
