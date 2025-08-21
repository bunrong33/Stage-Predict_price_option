// src/App.jsx
import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

// Auth / common
import LoginForm from "./components/common/LoginForm.jsx";
import TwoFactorAuth from "./components/common/TwoFactorAuth.jsx";

// Dashboards
import AdminDashboard from "./components/admin/AdminDashboard.jsx";
import ClientDashboard from "./components/client/ClientDashboard.jsx";

// Prediction pages (shared)
import PredictOption from "./components/Prediction/PredictOption.jsx";
import PredictHistory from "./components/Prediction/Components/PredictHistory.jsx";
import ModelPerformance from "./components/Prediction/Components/ModelPerformance.jsx";

// Guards
const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem("access_token");
  if (!token) return <Navigate to="/" replace />;
  return children;
};

// Role-based dashboard wrapper
const DashboardWrapper = () => {
  const role = localStorage.getItem("role"); // "admin" | "client"
  if (role === "admin") return <AdminDashboard />;
  if (role === "client") return <ClientDashboard />;
  return <div className="p-4">Unauthorized</div>;
};

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public */}
        <Route path="/" element={<LoginForm />} />
        <Route path="/2fa" element={<TwoFactorAuth />} />

        

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardWrapper />
            </ProtectedRoute>
          }
        />

        <Route
          path="/dashboard/predict"
          element={
            <ProtectedRoute>
              <PredictOption />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/history"
          element={
            <ProtectedRoute>
              <PredictHistory />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/model"
          element={
            <ProtectedRoute>
              <ModelPerformance />
            </ProtectedRoute>
          }
        />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
