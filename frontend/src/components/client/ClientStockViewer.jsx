// src/components/client/ClientStockViewer.jsx
import React, { useEffect, useState } from "react";

const ClientStockViewer = () => {
  const [stocks, setStocks] = useState([]);
  const [search, setSearch] = useState("");

  const fetchAllStocks = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/stocks");
      const data = await res.json();
      setStocks(data);
    } catch (err) {
      console.error("Failed to fetch stocks");
    }
  };

  useEffect(() => {
    fetchAllStocks();
  }, []);

  // filter stocks by search
  const filtered = stocks.filter((s) =>
    s.symbol.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="container mt-4">
      <h4>Available Stocks</h4>
      <input
        className="form-control mb-3 w-25"
        placeholder="Search by symbol..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <table className="table table-striped table-hover center">
        <thead className="table-primary">
          <tr>
            <th>Symbol</th><th>Price</th><th>Volume</th>
            <th>Ask</th><th>Bid</th><th>Strike</th>
            <th>Spot Price</th><th>Expiration</th>
          </tr>
        </thead>
        <tbody>
          {filtered.map((s) => (
            <tr key={s.symbol}>
              <td>{s.symbol}</td>
              <td>{s.price}</td>
              <td>{s.volume}</td>
              <td>{s.ask}</td>
              <td>{s.bid}</td>
              <td>{s.strike}</td>
              <td>{s.spot_price}</td>
              <td>{s.expiration_date || "-"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default ClientStockViewer;
