// src/components/client/ClientDashboard.jsx
import React, { useState } from "react";
import DashboardLayout from "../common/DashboardLayout.jsx";
import ClientStockViewer from "./ClientStockViewer.jsx";
import ExchangeRate from "./ExchangeRate.jsx";

export default function ClientDashboard() {
  const [active, setActive] = useState("stocks"); // 'stocks' | 'fx'

  return (
    <DashboardLayout>
      <div className="client-dashboard-wrapper">
        <h2>Client Dashboard</h2>

        <ul className="nav nav-tabs">
          <li className="nav-item" onClick={() => setActive("stocks")}>
            <button className={`nav-link ${active === "stocks" ? "active" : ""}`}>
              <i className="bi bi-graph-up"></i> View Stock
            </button>
          </li>
          <li className="nav-item" onClick={() => setActive("fx")}>
            <button className={`nav-link ${active === "fx" ? "active" : ""}`}>
              <i className="bi bi-currency-exchange"></i> Exchange Rate
            </button>
          </li>
        </ul>

        <div className="tab-content mt-3">
          {active === "stocks" && <ClientStockViewer />}
          {active === "fx" && <ExchangeRate />}
        </div>
      </div>
    </DashboardLayout>
  );
}
