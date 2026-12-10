import { Navigate, useLocation } from "react-router-dom";
import { getCatalogToken } from "../../catalogApi.js";

export default function RequireCatalogAuth({ children }) {
  const location = useLocation();
  if (!getCatalogToken()) return <Navigate to="/admin/mandeep" state={{ from: location.pathname }} replace />;
  return children;
}
