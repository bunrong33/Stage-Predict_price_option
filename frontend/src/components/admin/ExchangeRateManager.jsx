// src/components/admin/ExchangeRateManager.jsx
import React, { useEffect, useMemo, useState } from "react";
import api from "../../api";

const CURRENCIES = [
  "USD","EUR","GBP","JPY","CHF","CAD","AUD","NZD","CNY","HKD","SEK","NOK",
  "DKK","SGD","ZAR","MXN","BRL","INR","KRW","TWD","KHR"
];

const emptyForm = { base: "USD", quote: "EUR" };
const fmt = (v, d = 6) => (v == null || Number.isNaN(+v) ? "-" : (+v).toFixed(d));
const ts = (v) => (v ? new Date(v).toLocaleString() : "-");

// ---- helpers to normalize backend fields -----------------------------------
const normRate = (p) => p.rate ?? p.last_rate ?? p.fx_rate ?? null;
const normUpdated = (p) => p.updated_at ?? p.as_of_utc ?? p.last_updated ?? null;
// ----------------------------------------------------------------------------

export default function ExchangeRateManager() {
  const [pairs, setPairs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  // converter widget
  const [conv, setConv] = useState({ base: "USD", quote: "EUR", amount: 1 });
  const [convRes, setConvRes] = useState(null);
  const onConvChange = (e) => {
    const { name, value } = e.target;
    setConv((s) => ({ ...s, [name]: name === "amount" ? value : value }));
    setConvRes(null);
  };

  // create/edit
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [previewRate, setPreviewRate] = useState(null);
  const isEditing = useMemo(() => editingId != null, [editingId]);
  const onFormChange = (e) => {
    const { name, value } = e.target;
    setForm((s) => ({ ...s, [name]: value }));
    setPreviewRate(null);
  };

  const openCreate = () => { setEditingId(null); setForm(emptyForm); setPreviewRate(null); setShowForm(true); };
  const openEdit = (p) => { setEditingId(p.id); setForm({ base: p.base, quote: p.quote }); setPreviewRate(null); setShowForm(true); };
  const closeForm = () => { if (!busy) { setShowForm(false); setEditingId(null); setForm(emptyForm); setPreviewRate(null); } };

  const fetchPairs = async () => {
    try {
      setErr(""); setLoading(true);
      // list pairs
      const { data } = await api.get("/exchange/api/admin/exchange/pairs");
      setPairs(Array.isArray(data) ? data : []);
    } catch (e) {
      setErr("Failed to load exchange pairs.");
    } finally {
      setLoading(false);
    }
  };

  const preview = async () => {
    if (!form.base || !form.quote) return;
    try {
      setPreviewRate("…");
      const { data } = await api.get(`/exchange/api/forex/${form.base}/${form.quote}`);
      setPreviewRate(typeof data === "number" ? data : (data?.rate ?? null));
    } catch {
      setPreviewRate(null);
    }
  };

  const save = async (e) => {
    e.preventDefault();
    try {
      setBusy(true); setErr("");
      if (isEditing) {
        await api.put(`/exchange/api/admin/exchange/pairs/${editingId}`, form);
      } else {
        await api.post(`/exchange/api/admin/exchange/pairs`, form);
      }
      await fetchPairs(); closeForm();
    } catch (e) {
      setErr(e?.response?.data?.detail || e?.message || "Failed to save pair.");
    } finally { setBusy(false); }
  };

  const remove = async (id) => {
    if (!window.confirm("Delete this pair?")) return;
    try {
      setBusy(true);
      await api.delete(`/exchange/api/admin/exchange/pairs/${id}`);
      await fetchPairs();
    } catch { setErr("Delete failed."); } finally { setBusy(false); }
  };

  const refreshAll = async () => {
    try { setBusy(true); await api.post(`/exchange/api/admin/exchange/fetch`); await fetchPairs(); }
    catch { setErr("Failed to refresh all pairs."); }
    finally { setBusy(false); }
  };
  const refreshOne = async (id) => {
    try { setBusy(true); await api.post(`/exchange/api/admin/exchange/fetch/${id}`); await fetchPairs(); }
    catch { setErr("Failed to refresh this pair."); }
    finally { setBusy(false); }
  };

const convert = async () => {
  try {
    setConvRes("…");
    const { data } = await api.get(
      `/exchange/api/forex/${conv.base}/${conv.quote}`,
      { params: { amount: conv.amount || undefined } }
    );

    if (typeof data === "number") {
      setConvRes({
        rate: data,
        converted: (conv.amount || 1) * Number(data),
        as_of: null,
      });
    } else {
      const rate = data.rate ?? data.fx_rate ?? null;
      setConvRes({
        rate,
        converted:
          data.converted ??
          (rate != null ? Number(conv.amount || 1) * Number(rate) : null),
        as_of: data.as_of_utc ?? data.updated_at ?? null,
      });
    }
  } catch {
    setConvRes(null);
  }
};


  useEffect(() => { fetchPairs(); }, []);

  // Build a sorted set of currencies from pairs for convenience in the converter
  const currenciesFromPairs = useMemo(() => {
    const s = new Set();
    pairs.forEach((p) => { if (p.base) s.add(p.base); if (p.quote) s.add(p.quote); });
    return Array.from(s);
  }, [pairs]);
  const currencyOptions = currenciesFromPairs.length ? currenciesFromPairs : CURRENCIES;

  return (
    <div>
      <div className="d-flex align-items-center justify-content-between mb-3">
        <h5 className="m-0">Exchange Rates</h5>
        <div className="d-flex gap-2">
          {/* <button className="btn btn-outline-secondary btn-sm" onClick={fetchPairs} disabled={loading || busy}>
            {loading ? "Loading…" : "Reload"}
          </button> */}
          <button className="btn btn-outline-primary btn-sm" onClick={refreshAll} disabled={busy || !pairs.length } >
            Refresh All
          </button>
          <button className="btn btn-primary btn-sm" onClick={openCreate} disabled={busy}>
             Add Pair
          </button>
        </div>
      </div>

      {err && <div className="alert alert-danger py-2">{err}</div>}

      {/* Converter */}
<div className="card mb-3 shadow-sm border-0">
  <div className="card-body px-4">
    <form className="row g-3 align-items-end" onSubmit={(e) => { e.preventDefault(); convert(); }}>
      <div className="col-12 col-md-3">
        <label className="form-label">From</label>
        <select
          name="base"
          className="form-select"
          value={conv.base}
          onChange={onConvChange}
        >
          {currencyOptions.map((c) => (
            <option key={`from-${c}`} value={c}>{c}</option>
          ))}
        </select>
      </div>

      <div className="col-12 col-md-1 d-flex align-items-end">
        <button
          type="button"
          className="btn btn-outline-secondary w-100"
          title="Swap"
          onClick={() => setConv((s) => ({ ...s, base: s.quote, quote: s.base }))}
        >
          ⇄
        </button>
      </div>

      <div className="col-12 col-md-3">
        <label className="form-label">To</label>
        <select
          name="quote"
          className="form-select"
          value={conv.quote}
          onChange={onConvChange}
        >
          {currencyOptions.map((c) => (
            <option key={`to-${c}`} value={c}>{c}</option>
          ))}
        </select>
      </div>

      <div className="col-12 col-md-3">
        <label className="form-label">Amount</label>
        <input
          name="amount"
          type="number"
          step="any"
          className="form-control"
          value={conv.amount}
          onChange={onConvChange}
        />
      </div>

      <div className="col-12 col-md-2 d-flex align-items-end">
        <button
          type="submit"
          className="btn btn-primary"
          style={{ minWidth: "120px", whiteSpace: "nowrap" }}
        >
          {convRes === "…" ? "Converting…" : "Convert"}
        </button>
      </div>
    </form>

    {/* Result block (summary line + small table) */}
    {convRes && convRes !== "…" && (
      <div className="mt-3">
        <div className="mb-2">
          <strong>{Number(conv.amount || 1).toFixed(2)} {conv.base}</strong>
          {" "} → {" "}
          <strong>{fmt(convRes.converted, 4)} {conv.quote}</strong>
        </div>
        <div className="small text-muted">
          Rate: {fmt(convRes.rate)} {conv.quote}/{conv.base}
          {convRes.as_of ? ` • as of ${new Date(convRes.as_of).toLocaleString()}` : ""}
        </div>

        <div className="table-responsive mt-3">
          <table className="table table-sm table-bordered">
            <thead className="table-light">
              <tr>
                <th style={{width:200}}>Base</th>
                <th style={{width:200}}>Quote</th>
                <th style={{width:200}}>Amount</th>
                <th style={{width:200}}>Rate</th>
                <th style={{width:200}}>Converted</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="fw-semibold">{conv.base}</td>
                <td className="fw-semibold">{conv.quote}</td>
                <td>{fmt(conv.amount, 2)}</td>
                <td>{fmt(convRes.rate)}</td>
                <td className="fw-semibold">{fmt(convRes.converted, 4)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    )}
  </div>
</div>


      {/* List */}
      <div className="table-responsive">
        <table className="table table-sm table-striped align-middle">
          <thead>
            <tr>
              <th style={{width:200}}>Base</th>
              <th style={{width:200}}>Quote</th>
              <th style={{width:200}}>Rate</th>
              <th style={{width:200}}>Updated</th>
              <th style={{ width: 200 }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {pairs.map((p) => (
              <tr key={p.id}>
                {/* <td>{p.id}</td> */}
                <td className="fw-semibold">{p.base}</td>
                <td className="fw-semibold">{p.quote}</td>
                <td>{fmt(normRate(p))}</td>
                <td>{ts(normUpdated(p))}</td>
                <td>
                  <div className="btn-group btn-group-sm">
                    <button className="btn btn-outline-secondary" onClick={() => openEdit(p)} disabled={busy}>Edit</button>
                    <button className="btn btn-outline-primary" onClick={() => refreshOne(p.id)} disabled={busy}>Refresh</button>
                    <button className="btn btn-outline-danger" onClick={() => remove(p.id)} disabled={busy}>Delete</button>
                  </div>
                </td>
              </tr>
            ))}
            {!pairs.length && !loading && (
              <tr>
                <td colSpan={6} className="text-center text-muted py-4">
                  No pairs yet. Click <b> Add Pair</b> to create one.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Create / Edit inline card */}
      {showForm && (
        <div className="card mt-3">
          <div className="card-body">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h6 className="m-0">{isEditing ? "Edit Pair" : "Create Pair"}</h6>
              <button className="btn btn-sm btn-outline-secondary" onClick={closeForm} disabled={busy}>Close</button>
            </div>

            <form onSubmit={save} className="row g-3">
              <div className="col-12 col-md-4">
                <label className="form-label">Base</label>
                <select name="base" className="form-select" value={form.base} onChange={onFormChange}>
                  {CURRENCIES.map((c) => <option key={`b-${c}`} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="col-12 col-md-4">
                <label className="form-label">Quote</label>
                <select name="quote" className="form-select" value={form.quote} onChange={onFormChange}>
                  {CURRENCIES.map((c) => <option key={`q-${c}`} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="col-12 col-md-4 d-flex align-items-end gap-2">
                <button type="button" className="btn btn-outline-secondary" onClick={preview} disabled={busy}>
                  Preview rate
                </button>
                <div className="small text-muted">
                  {previewRate === "…" ? "Fetching…" :
                    previewRate != null ? `= ${fmt(previewRate)}` : ""}
                </div>
              </div>
              <div className="col-12 d-flex gap-2">
                <button className="btn btn-primary" disabled={busy}>
                  {isEditing ? "Save Changes" : "Create"}
                </button>
                <button type="button" className="btn btn-outline-secondary" onClick={closeForm} disabled={busy}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
