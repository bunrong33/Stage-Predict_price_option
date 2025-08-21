import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./TwoFactorAuth.css";

function TwoFactorAuth() {
  const [qrCodeUrl, setQrCodeUrl] = useState("");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  //Load QR code on page load
  useEffect(() => {
    const fetchQrCode = async () => {
      const token = localStorage.getItem("access_token");
  
      try {
        const res = await fetch("http://localhost:8000/api/2fa", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (res.ok) {
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          setQrCodeUrl(url);
        } else {
          const errText = await res.text();
          console.error("Failed to fetch QR code:", res.status, errText);
          setError("Échec du chargement du code QR.");
        }
      } catch (err) {
        console.error("Erreur réseau pendant le chargement du QR code:", err.message);
        setError("Erreur réseau pendant le chargement du QR code.");
      }
    };

    fetchQrCode();
  }, []);

  //  Handle OTP verification
  const handleVerify = async (e) => {
    e.preventDefault();
    setError("");

    const token = localStorage.getItem("access_token");

    const formData = new URLSearchParams();
    formData.append("otp", otp);

    try {
      //  Verify OTP
      const res = await fetch("http://localhost:8000/api/verify-otp", {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.detail || "Code OTP invalide");
        return;
      }

      // Get user info (role)
      const meRes = await fetch("http://localhost:8000/api/me", {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const me = await meRes.json();
      localStorage.setItem("role", me.role); // Save "admin" or "client"
      console.log(" Logged in as:", me);

      // // Go to dashboard
      navigate("/dashboard")

    } catch (err) {
      console.error("Network error during OTP verification:", err.message);
      setError("Erreur réseau lors de la vérification du code OTP.");
    }
  };

  return (
    <div className="twofa-wrapper">
      <div className="twofa-left">
        <h4>Bienvenue sur</h4>
        <h1>QuantOptAI</h1>
        <img src="/pps-logo.png" alt="Logo PPS" className="logo" />
      </div>

      <div className="twofa-right">
        <form onSubmit={handleVerify} className="twofa-form">
          <h3>Pour activer la 2FA</h3>
          <p>Veuillez scanner ce code QR avec votre application d’authentification</p>

          {qrCodeUrl && <img src={qrCodeUrl} alt="QR Code" className="qr-code" />}

          <input
            type="text"
            placeholder="Code de vérification"
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            required
          />

          <button type="submit">Valider</button>

          {error && <p className="error mt-2 text-danger">{error}</p>}
        </form>
      </div>
    </div>
  );
}

export default TwoFactorAuth;
