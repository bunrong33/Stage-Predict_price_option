import React, { useEffect, useMemo, useState } from "react";

const API_BASE = "http://localhost:8000/api";
const token = () => localStorage.getItem("access_token");

export default function PredictHistory() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const fetchHistory = async () => {
    setErr("");
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/predict/history`, {
        headers: { Authorization: `Bearer ${token()}` },
      });
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json(); // array of records
      setRows(Array.isArray(data) ? data : data?.history ?? []);
    } catch (e) {
      setErr(e.message || "Failed to fetch history");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchHistory(); }, []);

  const downloadCsv = () => {
    if (!rows?.length) return;
    const headers = [
      "id", "timestamp", "symbol", "option_type",
      "spot_price", "strike", "bid", "ask", "moneyness", "predictions_price",
    ];
    const csv = [
      headers.join(","),
      ...rows.map(r =>
        [
          r.id ?? "",
          r.timestamp ?? "",
          r.symbol ?? "",
          r.option_type ?? "",
          r.spot_price ?? "",
          r.strike ?? "",
          r.bid ?? "",
          r.ask ?? "",
          r.moneyness ?? "",
          r.predictions_price ?? r.prediction ?? "",
        ].join(",")
      ),
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `prediction_history_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const table = useMemo(() => (
    <div className="table-hover table-responsive">
      <table className="table secondary ">
        <thead>
          <tr>
            {/* <th>#</th> */}
            <th style={{width: 200}}>Time</th>
            <th style={{width: 100}}>Symbol</th>
            <th style={{width: 100}}>Type</th>
            <th style={{width: 200}}>Spot Price</th>
            <th style={{width: 100}} >Strike</th>
            <th style={{width: 100}}>Bid</th>
            <th style={{width: 100}}>Ask</th>
            <th style={{width: 200}}>Moneyness</th>
            <th style={{width: 200}}>Predicted</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id ?? `${r.timestamp}-${Math.random()}`}>
              {/* <td>{r.id ?? ""}</td> */}
              <td>{r.timestamp ? new Date(r.timestamp).toLocaleString() : ""}</td>
              <td>{r.symbol ?? ""}</td>
              <td className="text-uppercase">{r.option_type}</td>
              <td>{r.spot_price}</td>
              <td>{r.strike}</td>
              <td>{r.bid}</td>
              <td>{r.ask}</td>
              <td>{r.moneyness}</td>
              <td>{r.predictions_price ?? r.prediction}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ), [rows]);

  return (
    <div>
      <div className="d-flex align-items-center justify-content-between mb-3">
        <h6 className="m-0">Prediction History</h6>
        <div className="d-flex gap-2">
          <button className="btn btn-outline-secondary btn-sm" onClick={fetchHistory} disabled={loading}>
            {loading ? "Refreshing..." : "Refresh"}
          </button>
          <button className="btn btn-outline-primary btn-sm" onClick={downloadCsv} disabled={!rows?.length}>
            Download CSV
          </button>
        </div>
      </div>

      {err && <div className="alert alert-danger">{err}</div>}
      {loading ? <div>Loading…</div> : rows?.length ? table : <div>No history yet.</div>}
    </div>
  );
}
