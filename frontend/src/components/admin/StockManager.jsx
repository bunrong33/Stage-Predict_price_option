import React, { useEffect, useMemo, useState } from "react";

const API_BASE = "http://localhost:8000/api";

export default function StockManager() {
  const [stocks, setStocks] = useState([]);
  const [tickersInput, setTickersInput] = useState("AAPL");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [editRow, setEditRow] = useState(null);

  const token = useMemo(() => localStorage.getItem("access_token") || "", []);

  const authHeaders = useMemo(
    () =>
      token
        ? {
            Authorization: `Bearer ${token}`,
          }
        : {},
    [token]
  );

  /** UTILITIES */
  const showError = (msg) => {
    setError(msg);
    setTimeout(() => setError(""), 5000);
  };
  const showNotice = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 3000);
  };

  /** API CALLS */
  const fetchAllStocks = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE}/stocks`);
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      setStocks(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
      showError("Failed to load stocks.");
    } finally {
      setLoading(false);
    }
  };

  const handleFetch = async () => {
    setError("");
    setNotice("");
    setFetching(true);
    try {
      const tickers = tickersInput
        .split(",")
        .map((t) => t.trim().toUpperCase())
        .filter(Boolean);

      if (tickers.length === 0) {
        showError("Please enter at least one ticker (comma separated).");
        return;
      }

      const res = await fetch(`${API_BASE}/admin/stocks/fetch`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders,
        },
        body: JSON.stringify({ tickers }),
      });
      if (!res.ok) throw new Error(await res.text());

      await fetchAllStocks();
      showNotice("Stock data fetched successfully.");
    } catch (e) {
      console.error(e);
      showError("Failed to fetch stocks.");
    } finally {
      setFetching(false);
    }
  };

  const handleRefreshAll = async () => {
    setError("");
    setNotice("");
    setRefreshing(true);
    try {
      const res = await fetch(`${API_BASE}/admin/stocks/refresh`, {
        method: "POST",
        headers: {
          ...authHeaders,
        },
      });
      if (!res.ok) throw new Error(await res.text());

      await fetchAllStocks();
      showNotice("All stocks refreshed successfully.");
    } catch (e) {
      console.error(e);
      showError("Failed to refresh stocks.");
    } finally {
      setRefreshing(false);
    }
  };

  const handleEdit = async (symbol, stock) => {
    setError("");
    setNotice("");
    try {
      const res = await fetch(`${API_BASE}/admin/stocks/${symbol}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders,
        },
        body: JSON.stringify(stock),
      });
      if (!res.ok) throw new Error(await res.text());
      setEditRow(null);
      await fetchAllStocks();
      showNotice(`Saved changes for ${symbol}.`);
    } catch (e) {
      console.error(e);
      showError("Update failed.");
    }
  };

  const handleDelete = async (symbol) => {
    if (!window.confirm(`Delete ${symbol}?`)) return;

    setError("");
    setNotice("");
    try {
      const res = await fetch(`${API_BASE}/admin/stocks/${symbol}`, {
        method: "DELETE",
        headers: {
          ...authHeaders,
        },
      });
      if (!res.ok) throw new Error(await res.text());
      await fetchAllStocks();
      showNotice(`${symbol} deleted.`);
    } catch (e) {
      console.error(e);
      showError("Delete failed.");
    }
  };

  /** EFFECTS */
  useEffect(() => {
    fetchAllStocks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** RENDER */
  return (
    <div className="container mt-4">
      <h4>Manage Lastest Stock</h4>

      <div className="d-flex gap-2 mb-3 align-items-center">
        <input
          className="form-control w-25"
          value={tickersInput}
          onChange={(e) => setTickersInput(e.target.value)}
          placeholder="Enter tickers (comma separated)"
        />

        <button
          className="btn btn-success"
          onClick={handleFetch}
          disabled={fetching || refreshing}
        >
          {fetching ? "Fetching..." : "Fetch Data"}
        </button>

        <button
          className="btn btn-primary"
          onClick={handleRefreshAll}
          disabled={refreshing || fetching}
          title="Refresh every stock currently stored in the database"
        >
          {refreshing ? "Refreshing..." : "Refresh All"}
        </button>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}
      {notice && <div className="alert alert-success">{notice}</div>}

      <div className="table-responsive">
        <table className="table scrollable table-striped table-hover">
          <thead className="table-secondary">
            <tr>
              <th style={{width : 100}}>Symbol</th>
              <th style={{width : 100}}>Price</th>
              <th style={{width : 100}}>Volume</th>
              <th style={{width : 100}}>Ask</th>
              <th style={{width : 100}}>Bid</th>
              <th style={{width : 100}}>Strike</th>
              <th style={{width : 200}}>Spot Price</th>
              <th style={{width : 200}}>Expiration</th>
              <th style={{ width: 200 }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="9">Loading...</td>
              </tr>
            ) : stocks.length === 0 ? (
              <tr>
                <td colSpan="9">No stocks found.</td>
              </tr>
            ) : (
              stocks.map((s) => {
                const isEditing = editRow === s.symbol;
                return (
                  <tr key={s.symbol}>
                    <td className="fw-semibold">{s.symbol}</td>

                    {isEditing ? (
                      <>
                        <td>
                          <input
                            className="form-control form-control-sm"
                            type="number"
                            step="any"
                            value={s.price ?? ""}
                            onChange={(e) =>
                              setStocks((prev) =>
                                prev.map((st) =>
                                  st.symbol === s.symbol
                                    ? { ...st, price: e.target.value }
                                    : st
                                )
                              )
                            }
                          />
                        </td>
                        <td>
                          <input
                            className="form-control form-control-sm"
                            type="number"
                            step="1"
                            value={s.volume ?? ""}
                            onChange={(e) =>
                              setStocks((prev) =>
                                prev.map((st) =>
                                  st.symbol === s.symbol
                                    ? { ...st, volume: e.target.value }
                                    : st
                                )
                              )
                            }
                          />
                        </td>
                        <td>
                          <input
                            className="form-control form-control-sm"
                            type="number"
                            step="any"
                            value={s.ask ?? ""}
                            onChange={(e) =>
                              setStocks((prev) =>
                                prev.map((st) =>
                                  st.symbol === s.symbol
                                    ? { ...st, ask: e.target.value }
                                    : st
                                )
                              )
                            }
                          />
                        </td>
                        <td>
                          <input
                            className="form-control form-control-sm"
                            type="number"
                            step="any"
                            value={s.bid ?? ""}
                            onChange={(e) =>
                              setStocks((prev) =>
                                prev.map((st) =>
                                  st.symbol === s.symbol
                                    ? { ...st, bid: e.target.value }
                                    : st
                                )
                              )
                            }
                          />
                        </td>
                        <td>
                          <input
                            className="form-control form-control-sm"
                            type="number"
                            step="any"
                            value={s.strike ?? ""}
                            onChange={(e) =>
                              setStocks((prev) =>
                                prev.map((st) =>
                                  st.symbol === s.symbol
                                    ? { ...st, strike: e.target.value }
                                    : st
                                )
                              )
                            }
                          />
                        </td>
                        <td>
                          <input
                            className="form-control form-control-sm"
                            type="number"
                            step="any"
                            value={s.spot_price ?? ""}
                            onChange={(e) =>
                              setStocks((prev) =>
                                prev.map((st) =>
                                  st.symbol === s.symbol
                                    ? { ...st, spot_price: e.target.value }
                                    : st
                                )
                              )
                            }
                          />
                        </td>
                        <td>
                          <input
                            className="form-control form-control-sm"
                            type="text"
                            placeholder="YYYY-MM-DD or blank"
                            value={s.expiration_date ?? ""}
                            onChange={(e) =>
                              setStocks((prev) =>
                                prev.map((st) =>
                                  st.symbol === s.symbol
                                    ? {
                                        ...st,
                                        expiration_date: e.target.value,
                                      }
                                    : st
                                )
                              )
                            }
                          />
                        </td>
                        <td>
                          <button
                            className="btn btn-success btn-sm me-1"
                            onClick={() => handleEdit(s.symbol, s)}
                          >
                            Save
                          </button>
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => setEditRow(null)}
                          >
                            Cancel
                          </button>
                        </td>
                      </>
                    ) : (
                      <>
                        <td>{s.price}</td>
                        <td>{s.volume}</td>
                        <td>{s.ask}</td>
                        <td>{s.bid}</td>
                        <td>{s.strike}</td>
                        <td>{s.spot_price}</td>
                        <td>{s.expiration_date || "-"}</td>
                        <td>
                          <button
                            className="btn btn-warning btn-sm me-1"
                            onClick={() => setEditRow(s.symbol)}
                          >
                            Edit
                          </button>
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDelete(s.symbol)}
                          >
                            Delete
                          </button>
                        </td>
                      </>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
