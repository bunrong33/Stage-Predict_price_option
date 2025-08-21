import React, { useEffect, useState } from "react";
import StockManager from './StockManager';
import ExchangeRateManager from './ExchangeRateManager.jsx';
import DashboardLayout from "../common/DashboardLayout";
import UserManager from './UserManager';

const AdminDashboard = () => {
  const [activeTab,setActiveTab] = useState('stock')
  const renderTab = () => {
    switch (activeTab){
      case 'stock':
        return <StockManager />
      case 'exchange':
        return <ExchangeRateManager />
      case 'users':
        return <UserManager />
      default: 
        return <StockManager />
    }
  };

  
  return (
  <DashboardLayout>
      <div className="admin-dashboard-wrapper">
        <h2>Admin Dashboard</h2>
        <ul className="nav nav-tabs">
          <li className="nav-item" onClick={() => setActiveTab("stock")}>
            <button className={`nav-link ${activeTab === "stock" ? "active" : ""}`}>
              <i className="bi bi-clipboard-check"></i> Manage Stock
            </button>
          </li>
          <li className="nav-item" onClick={() => setActiveTab("exchange")}>
            <button className={`nav-link ${activeTab === "exchange" ? "active" : ""}`}>
              <i className="bi bi-diagram-3"></i> Exchange Rate
            </button>
          </li>
          <li className="nav-item" onClick={() => setActiveTab("users")}>
            <button className={`nav-link ${activeTab === "users" ? "active" : ""}`}>
              <i className="bi bi-people"></i> Manage Users
            </button>
          </li>
        </ul>

        <div className="tab-content mt-3">
          {activeTab === "stock" && <StockManager />}
          {activeTab === "exchange" && <ExchangeRateManager />}
          {activeTab === "users" && <UserManager />}
        </div>
      </div>
    </DashboardLayout>
  );

};
export default AdminDashboard;