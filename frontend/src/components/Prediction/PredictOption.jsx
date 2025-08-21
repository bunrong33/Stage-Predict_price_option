// src/components/Prediction/PredictOption.jsx
import React, { useState } from "react";
import DashboardLayout from "../common/DashboardLayout"; // same wrapper used by AdminDashboard
import PredictForm from "./Components/PredictForm.jsx";
import PredictHistory from "./Components/PredictHistory.jsx";
import ModelPerformance from "./Components/ModelPerformance.jsx";

export default function PredictOption() {
  
  const [activeTab, setActiveTab] = useState("predict");

  return (
    <DashboardLayout>
      <div className="admin-dashboard-wrapper">
        <h2>Prediction Option pricing</h2>

        <ul className="nav nav-tabs">
          <li className="nav-item" onClick={() => setActiveTab("predict")}>
            <button
              className={`nav-link ${activeTab === "predict" ? "active" : ""}`}
              type="button"
            >
              <i className="bi bi-clipboard-check"></i> Predict
            </button>
          </li>

          <li className="nav-item" onClick={() => setActiveTab("history")}>
            <button
              className={`nav-link ${activeTab === "history" ? "active" : ""}`}
              type="button"
            >
              <i className="bi bi-clock-history"></i> History
            </button>
          </li>

          <li className="nav-item" onClick={() => setActiveTab("model")}>
            <button
              className={`nav-link ${activeTab === "model" ? "active" : ""}`}
              type="button"
            >
              <i className="bi bi-graph-up-arrow"></i> Model Performance
            </button>
          </li>
        </ul>

        {/* Content */}
        <div className="tab-content mt-3">
          {activeTab === "predict" && <PredictForm />}
          {activeTab === "history" && <PredictHistory />}
          {activeTab === "model" && <ModelPerformance />}
        </div>
      </div>
    </DashboardLayout>
  );
}
