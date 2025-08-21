import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Login.css";

function LoginForm() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const navigate = useNavigate(); 

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess(false);

    const formData = new URLSearchParams();
    formData.append("username", username);
    formData.append("password", password);

    try {
      const res = await fetch("http://localhost:8000/api/token", {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.detail || "Login failed");
      }

      // Save token
      localStorage.setItem("access_token", data.access_token);
      setSuccess(true);

      // Redirect to 2FA page
      navigate("/2fa",{replace : true});

    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="login-wrapper">
      <div className="login-left">
        <h4>Bienvenue sur</h4>
        <h1>QuantOptAI</h1>
        <img src="/pps-logo.png" alt="Logo PPS" className="image"  />
      </div>

      <div className="login-right">
        <form onSubmit={handleSubmit} className="login-form">
          <h2>Se connecter</h2>

          <input
            type="text"
            placeholder="E-mail"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />

          <input
            type="password"
            placeholder="Mot de passe *"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <div className="form-footer">
            <a href="#" className="forgot-password">Mot de passe oublié ?</a>
            <button type="submit" style={{ backgroundColor: '#d9d6f5ff', color: '#1700e4ff' }}>Se connecter</button>
          </div>

          {error && <p className="error">{error}</p>}
          {success && <p className="success">Connexion réussie !</p>}
        </form>
      </div>
    </div>
  );
}

export default LoginForm;
