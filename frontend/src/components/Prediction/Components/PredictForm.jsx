import React, { useState } from "react";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api";
const token = () => localStorage.getItem("access_token");
const TICKERS = [
  "AAPL","MSFT","GOOGL","AMZN","META","TSLA","NVDA","JPM","JNJ","V","PG",
  "UNH","HD","MA","XOM","BAC","PFE","VZ","KO","DIS","PEP","MRK","T","ABT",
  "CSCO","CVX","INTC","WMT","ADBE","CRM","NFLX","MCD","ORCL","NKE","LLY",
  "WFC","COST","MDT","DHR","ACN","TMO","TXN","NEE","AVGO","HON","QCOM",
  "PM","IBM","UPS","UNP","BA","LOW","LIN","SBUX","RTX","BMY","GS","INTU",
  "CAT","SPGI","AMGN","PLD","ISRG","AMAT","BLK","NOW","ZTS","GE","ADI",
  "CB","LRCX","DE","SYK","MMC","GILD","ADP","CI","MS","MO","TGT","MDLZ",
  "BKNG","REGN","VRTX","SCHW","ETN","PGR","MU","APD","SO","ADSK","EL","CL",
  "EW","CME","AON","SLB","STZ","BIIB","MAR","IDXX","HUM","AEP","ILMN","LHX",
  "PSA","FIS","ROST","CTSH","ITW","MNST","ORLY","MCK","AZO","DLR","PAYX",
  "HPQ","EMR","WELL","ALGN","PRU","KMB","ECL","MSI","VLO","EXC","TEL","WMB",
  "KMI","SPG","WBA","HCA","CMG","CDNS","TT","PCAR","TTWO","DG","ROK","VRSK",
  "TSCO","CTAS","CNC","AMP","CARR","BAX","RSG","NEM","CHTR","TRV","FAST",
  "ALL","HIG","AFL","ZBH","OTIS","IQV","PH","DOV","DLTR","HSY","EFX","CINF",
  "KEYS","CMS","BKR","DRI","ED","PEG","FTNT","TDG","MTD","ATO","AEE","FE",
  "AWK","XEL","BALL","SRE"
];

// helpers
const toNum = (v) =>
  v === "" || v === null || v === undefined ? undefined : Number(v);

const n = (v, d = 6) =>
  v === null || v === undefined || v === "" || Number.isNaN(Number(v))
    ? "-"
    : Number(v).toFixed(d);

export default function PredictForm() {
  const [form, setForm] = useState({
    symbol: "",
    option_type: "call",
    strike: "",
    bid: "",
    ask: "",
    spot_price: "",
  });

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const onChange = (e) => {
    const { name, value } = e.target;
    // keep symbol uppercase for ticker match
    const v = name === "symbol" ? (value || "").toUpperCase() : value;
    setForm((s) => ({ ...s, [name]: v }));
  };

  const clear = () => {
    setError("");
    setResult(null);
    setForm({
      symbol: "",
      option_type: "call",
      strike: "",
      bid: "",
      ask: "",
      spot_price: "",
    });
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setResult(null);

    if (!form.option_type) return setError("Please choose option type.");
    if (form.spot_price === "" || form.strike === "")
      return setError("Strike and Spot Price are required.");

    // only pass symbol if it’s in the approved list (still optional)
    const sym = form.symbol?.trim().toUpperCase();
    const symbol = sym && TICKERS.includes(sym) ? sym : undefined;

    const payload = {
      option_type: form.option_type,
      spot_price: toNum(form.spot_price),
      strike: toNum(form.strike),
      bid: toNum(form.bid) ?? 0,
      ask: toNum(form.ask) ?? 0,
      symbol, // optional + validated
    };

    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}/predict/form`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token()}`,
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error((await res.text()) || `Request failed (${res.status})`);

      const data = await res.json();
      const prediction_value =
        data.predictions_price ?? data.predicted_price ?? data.prediction ?? null;

      setResult({
        ...data,
        prediction_value,
        request: payload,
      });
    } catch (err) {
      setError(err?.message || "Prediction failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <form onSubmit={submit} className="row g-3">
        <div className="col-12 col-md-6">
          <label className="form-label">Symbol </label>
          <input
            className="form-control"
            name="symbol"
            list="ticker-list"
            placeholder="Type or choose…"
            value={form.symbol}
            onChange={onChange}
            autoComplete="off"
          />
          <datalist id="ticker-list">
            {TICKERS.map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
        </div>

        <div className="col-12 col-md-6">
          <label className="form-label">Option Type</label>
          <select
            className="form-select"
            name="option_type"
            value={form.option_type}
            onChange={onChange}
          >
            <option value="call">Call</option>
            <option value="put">Put</option>
          </select>
        </div>

        <div className="col-12 col-md-6">
          <label className="form-label">Strike </label>
          <input
            className="form-control"
            name="strike"
            // type="number"
            step="any"
            value={form.strike}
            onChange={onChange}
            required
          />
        </div>

        <div className="col-12 col-md-6">
          <label className="form-label">Bid</label>
          <input
            className="form-control"
            name="bid"
            // type="number"
            step="any"
            value={form.bid}
            onChange={onChange}
          />
        </div>

        <div className="col-12 col-md-6">
          <label className="form-label">Ask</label>
          <input
            className="form-control"
            name="ask"
            // type="number"
            step="any"
            value={form.ask}
            onChange={onChange}
          />
        </div>

        <div className="col-12 col-md-6">
          <label className="form-label">Spot Price </label>
          <input
            className="form-control"
            name="spot_price"
            // type="number"
            step="any"
            value={form.spot_price}
            onChange={onChange}
            required
          />
        </div>

        <div className="col-12 d-flex gap-2">
          <button className="btn btn-primary w-100" disabled={loading}>
            {loading ? "Predicting..." : "Predict"}
          </button>
          <button
            type="button"
            className="btn btn-outline-secondary w-100"
            onClick={clear}
            disabled={loading}
          >
            Annuler
          </button>
        </div>
      </form>

      {error && <div className="alert alert-danger mt-3">{error}</div>}

      {result && (
        <div className="mt-4">
          <div className="alert alert-success">
            <div className="fw-bold">Prediction Result</div>
            <div className="small text-muted">
              {result.symbol ? `Symbol: ${result.symbol} - ` : ""}
              {result.option_type?.toUpperCase()}{" "}
              {result.timestamp ? `| ${new Date(result.timestamp).toLocaleString()}` : ""}
            </div>
            <div className="mt-2 fs-5">
              Predicted Price: <strong>{n(result.prediction_value, 6)}</strong>
            </div>
          </div>

          {/* result table */}
          <div className="table-secondary table-responsive">
            <table className="table table-sm table-bordered align-middle">
              <thead className="table-secondary">
                <tr>
                  <th style={{width: 100 }}>Symbol</th>
                  <th style={{width: 200 }}>Option</th>
                  <th style={{width: 200 }}>Strike</th>
                  <th style={{width: 200 }}>Bid</th>
                  <th style={{width: 200 }}>Ask</th>
                  <th style={{width: 200 }}>Spot</th>
                  <th style={{width: 200 }}>Predicted</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>{result.request?.symbol || result.symbol || "-"}</td>
                  <td className="text-uppercase">
                    {result.request?.option_type || result.option_type || "-"}
                  </td>
                  <td>{n(result.request?.strike ?? result.strike)}</td>
                  <td>{n(result.request?.bid ?? result.bid)}</td>
                  <td>{n(result.request?.ask ?? result.ask)}</td>
                  <td>{n(result.request?.spot_price ?? result.spot_price)}</td>
                  <td className="fw-bold">{n(result.prediction_value)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
