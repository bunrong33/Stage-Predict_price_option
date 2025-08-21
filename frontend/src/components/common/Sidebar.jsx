// src/components/common/Sidebar.jsx
import React from "react";
import { NavLink, useNavigate } from "react-router-dom";

export default function Sidebar() {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("role");
    navigate("/", { replace: true });
  };

  const linkCls = ({ isActive }) =>
    `nav-link w-100 py-2 px-3 ${isActive ? "bg-primary text-white rounded" : "text-dark"}`;

  return (
    <aside
      className="d-flex flex-column vh-100 bg-white border-end"
      style={{ width: "250px" }}
    >
      {/* Logo */}
      <div className="text-center p-3 border-bottom">
        <img
          src="/pps-logo.png"
          alt="Logo PPS"
          style={{ maxWidth: "120px" }}
        />
      </div>

      {/* Navigation */}
      <ul className="nav flex-column mt-3">
        <li className="nav-item">
          <NavLink to="/dashboard" end className={linkCls}>
            Home
          </NavLink>
        </li>
        <li className="nav-item">
          <NavLink to="/dashboard/predict" className={linkCls}>
            Prediction
          </NavLink>
        </li>
        {/* <li className="nav-item">
          <NavLink to="/dashboard/settings" className={linkCls}>
            Paramètres
          </NavLink>
        </li> */}
      </ul>

      {/* Language  */}
      <div className="mt-auto p-3">
        <label className="form-label">Language</label>
        <select className="form-select mb-3" defaultValue="en">
          <option value="fr">Français</option>
          <option value="en">English</option>
        </select>

        {/* Logout */}
        <button
          className="btn btn-outline-danger w-100"
          onClick={handleLogout}
        >
          Logout
        </button>
      </div>
    </aside>
  );
}
