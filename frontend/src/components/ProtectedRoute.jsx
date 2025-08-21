import { Navigate, Outlet } from "react-router-dom";

export default function ProtectedRoute() {
  const token = localStorage.getItem("access_token");
  // If you already guard at a higher level, you can remove this
  return token ? <Outlet /> : <Navigate to="/login" replace />;
}
