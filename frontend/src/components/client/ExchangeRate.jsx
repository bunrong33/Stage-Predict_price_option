// src/components/client/ExchangeRate.jsx
import React, { useMemo, useState } from "react";
import api from "../../api";

const DEFAULTS = { base: "USD", quote: "EUR", amount: 1 };
const CURRENCIES = [
  "USD","EUR","GBP","JPY","CHF","CAD","AUD","NZD","CNY","HKD","SEK","NOK",
  "DKK","SGD","ZAR","MXN","BRL","INR","KRW","TWD","KHR"
];

const fmt = (v, d = 6) => (v == null || Number.isNaN(+v) ? "-" : (+v).toFixed(d));

export default function ExchangeRate() {
  const [form, setForm] = useState(DEFAULTS);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [result, setResult] = useState(null); // { rate, converted, as_of? }

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((s) => ({ ...s, [name]: name === "amount" ? value : value }));
    setResult(null); setErr("");
  };

  const swap = () => {
    setForm((s) => ({ ...s, base: s.quote, quote: s.base }));
    setResult(null); setErr("");
  };

  const convert = async (e) => {
    e?.preventDefault?.();
    setErr(""); setLoading(true); setResult(null);
    try {
      const { data } = await api.get(
        `/exchange/api/forex/${form.base}/${form.quote}`,
        { params: { amount: form.amount || undefined } }
      );
      // The backend may return a number or an object
      if (typeof data === "number") {
        const rate = data;
        setResult({ rate, converted: (+form.amount || 1) * rate });
      } else {
        const rate = data.rate ?? data.fx_rate ?? null;
        const converted = data.converted ?? (rate != null ? (+form.amount || 1) * rate : null);
        setResult({ rate, converted, as_of: data.as_of_utc ?? data.updated_at });
      }
    } catch (e) {
      setErr("Conversion failed.");
    } finally {
      setLoading(false);
    }
  };

  // Just to avoid same currency pairs in the dropdown UX
  const quoteChoices = useMemo(
    () => CURRENCIES.filter((c) => c !== form.base),
    [form.base]
  );

  return (
    <div>
      <h5 className="mb-3">Exchange Rate</h5>

      <form onSubmit={convert} className="row g-3">
        <div className="col-12 col-md-3">
          <label className="form-label">From</label>
          <select name="base" className="form-select" value={form.base} onChange={onChange}>
            {CURRENCIES.map((c) => <option key={`b-${c}`} value={c}>{c}</option>)}
          </select>
        </div>

        <div className="col-12 col-md-1 d-flex align-items-end">
          <button type="button" className="btn btn-outline-secondary w-100" onClick={swap}>
            ⇄
          </button>
        </div>

        <div className="col-12 col-md-3">
          <label className="form-label">To</label>
          <select name="quote" className="form-select" value={form.quote} onChange={onChange}>
            {quoteChoices.map((c) => <option key={`q-${c}`} value={c}>{c}</option>)}
          </select>
        </div>

        <div className="col-12 col-md-3">
          <label className="form-label">Amount</label>
          <input
            name="amount"
            className="form-control"
            type="number"
            step="any"
            value={form.amount}
            onChange={onChange}
          />
        </div>

        <div className="col-12 col-md-2 d-flex align-items-end">
          <button className="btn btn-primary w-100" disabled={loading}>
            {loading ? "Converting…" : "Convert"}
          </button>
        </div>
      </form>

      {err && <div className="alert alert-danger mt-3">{err}</div>}

      {result && (
        <div className="card mt-3">
          <div className="card-body">
            <div className="mb-1">
              <strong>{form.amount}</strong> {form.base} →{" "}
              <strong>{fmt(result.converted, 4)} {form.quote}</strong>
            </div>
            <div className="text-muted small">
              Rate: {fmt(result.rate)} {form.quote}/{form.base}
              {result.as_of ? ` • as of ${new Date(result.as_of).toLocaleString()}` : ""}
            </div>

            {/* Small table view */}
            <div className="table-responsive mt-3">
              <table className="table table-sm table-bordered">
                <thead className="table-light">
                  <tr>
                    <th>Base</th><th>Quote</th><th>Amount</th><th>Rate</th><th>Converted</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="fw-semibold">{form.base}</td>
                    <td className="fw-semibold">{form.quote}</td>
                    <td>{fmt(form.amount, 2)}</td>
                    <td>{fmt(result.rate)}</td>
                    <td className="fw-semibold">{fmt(result.converted, 4)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
