// src/components/Prediction/Components/ModelPerformance.jsx
import { useEffect, useMemo, useState } from "react";
import api from "../../../api";

const fmt = (v, d = 4) =>
  v === null || v === undefined || Number.isNaN(Number(v)) ? "-" : Number(v).toFixed(d);

const normalizeRow = (m) => {
  const name    = m.Model ?? m.model ?? "-";
  const trainMSE = m["Train MSE"] ?? m.train_mse ?? null;
  const testMSE  = m["Test MSE"]  ?? m.test_mse  ?? null;
  const trainR2  = m["Train R_squared"] ?? m.train_r2 ?? null;
  const testR2   = m["Test R_squared"]  ?? m.test_r2  ?? null;
  const rmse     = m.rmse ?? (testMSE != null ? Math.sqrt(Number(testMSE)) : null);
  return { name, trainR2, testR2, rmse, trainMSE, testMSE };
};

const bestIdx = (rows) => {
  if (!rows?.length) return -1;
  let idx = 0, best = -Infinity;
  rows.forEach((r, i) => {
    const s = Number(r.testR2 ?? -Infinity);
    if (s > best) { best = s; idx = i; }
  });
  return idx;
};

function PerfTable({ title, rows }) {
  const winner = useMemo(() => bestIdx(rows), [rows]);
  return (
    <div className="mb-5">
      <h6 className="mb-2">{title}</h6>
      <div className="overflow-auto">
        <table className="max-w-full text-sm border">
          <thead className="bg-gray-50">
            <tr>
              <th className="p-2 border" style={{width: 200 }} >Model</th>
              <th className="p-2 border" style={{width: 200 }}>Train R²</th>
              <th className="p-2 border" style={{width: 200 }}>Test R²</th>
              <th className="p-2 border" style={{width: 200 }}>RMSE</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((m, i) => (
              <tr key={`${m.name}-${i}`} className={i === winner ? "bg-green-50" : ""}>
                <td className="p-2 border font-medium">{m.name}</td>
                <td className="p-2 border">{fmt(m.trainR2)}</td>
                <td className="p-2 border font-semibold">{fmt(m.testR2)}</td>
                <td className="p-2 border">{fmt(m.rmse)}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td className="p-4 text-center text-gray-500" colSpan={4}>No model scores yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function ModelPerformance() {
  const [callModels, setCallModels] = useState([]);
  const [putModels, setPutModels]   = useState([]);
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState("");

  useEffect(() => {
    const fetchBoth = async () => {
      try {
        setError("");
        setLoading(true);

        const callRes = await api.get("/admin/model_score_call");
        setCallModels((Array.isArray(callRes.data) ? callRes.data : []).map(normalizeRow));

        const putRes = await api.get("/admin/model_score");
        setPutModels((Array.isArray(putRes.data) ? putRes.data : []).map(normalizeRow));
      } catch (e) {
        setError(
          e?.response?.status === 403
            ? "You need admin privileges to view model scores."
            : "Failed to load model scores."
        );
      } finally {
        setLoading(false);
      }
    };
    fetchBoth();
  }, []);

  if (loading) return <div>Loading...</div>;
  if (error)   return <div className="text-red-600 text-sm">{error}</div>;

  return (
    <div>
      <PerfTable title="Model Performance - Option Call" rows={callModels} />
      <PerfTable title="Model Performance - Option Put"  rows={putModels} />
    </div>
  );
}
