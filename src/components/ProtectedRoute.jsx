import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";

/**
 * Route protector wrapper based on authentication and optional role requirements.
 *
 * @param {object} props
 * @param {React.ReactNode} props.children
 * @param {string|string[]} [props.allowedRoles] - Optional roles permitted (e.g. 'farmer' or ['farmer', 'admin'])
 */
export default function ProtectedRoute({ children, allowedRoles }) {
  const { user, isAuthenticated, loading } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
        <span className="loading loading-spinner loading-lg text-green-700"></span>
        <p className="mt-4 text-sm font-semibold text-slate-600">
          {t("common.loading")}
        </p>
      </div>
    );
  }

  // If not authenticated, redirect to login while preserving the attempted URL
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // If role is restricted, check if user has permission
  if (allowedRoles) {
    const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];
    if (!roles.includes(user.role)) {
      // If role mismatch on checkout, redirect to cart with notice
      if (location.pathname === "/checkout") {
        return <Navigate to="/cart?notice=buyer_required" replace />;
      }
      // If general role mismatch, redirect to home or marketplace
      return <Navigate to="/marketplace" replace />;
    }
  }

  return children;
}
