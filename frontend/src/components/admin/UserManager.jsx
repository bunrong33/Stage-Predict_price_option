import React, { useEffect, useState } from "react";

function UserManager() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [newUser, setNewUser] = useState({ email: "", password: "", role: "client" });
  const [editUser, setEditUser] = useState(null);

  const token = localStorage.getItem("access_token");

  // Debug log for token
  useEffect(() => {
    console.log("Access token in localStorage:", token);
  }, [token]);

  // Fetch all users (admin only)
  const fetchUsers = async () => {
    if (!token) {
      setError("No access token found. Please log in again.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("http://localhost:8000/api/admin/users", {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });

      if (!res.ok) {
        const msg = await res.text();
        throw new Error(`Fetch failed (${res.status}): ${msg}`);
      }

      const data = await res.json();
      setUsers(data?.users ?? []);
    } catch (err) {
      console.error("Fetch Users Error:", err);
      setError("Unauthorized or failed to fetch users.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  // Input change handler
  const handleChange = (e) => {
    setNewUser({ ...newUser, [e.target.name]: e.target.value });
  };

  // Create new user
  const handleCreate = async (e) => {
    e.preventDefault();
    setError("");

    if (!token) {
      setError("No access token found. Please log in again.");
      return;
    }

    try {
      const isClient = newUser.role === "client";
      const url = isClient
        ? "http://localhost:8000/api/admin/clients"
        : "http://localhost:8000/api/admin/users";

      const headers = {
        Authorization: `Bearer ${token}`,
        ...(isClient
          ? { "Content-Type": "application/x-www-form-urlencoded" }
          : { "Content-Type": "application/json" }),
      };

      const body = isClient
        ? new URLSearchParams({ email: newUser.email })
        : JSON.stringify(newUser);

      const res = await fetch(url, {
        method: "POST",
        headers,
        body,
      });

      if (!res.ok) {
        const msg = await res.text();
        throw new Error(`Create failed (${res.status}): ${msg}`);
      }

      await fetchUsers();
      setNewUser({ email: "", password: "", role: "client" });
    } catch (err) {
      console.error("Create User Error:", err);
      setError(err.message);
    }
  };

  // Update user
  const handleUpdate = async (user) => {
    if (!token) {
      setError("No access token found. Please log in again.");
      return;
    }

    try {
      const body = new URLSearchParams({
        email: user.email,
        role: user.role,
      });

      const res = await fetch(`http://localhost:8000/api/admin/users/${user.users_id}`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body,
      });

      if (!res.ok) throw new Error("Failed to update user");

      setEditUser(null);
      await fetchUsers();
    } catch (err) {
      console.error("Update User Error:", err);
      setError(err.message);
    }
  };

  // Delete user
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this user?")) return;

    if (!token) {
      setError("No access token found. Please log in again.");
      return;
    }

    try {
      const res = await fetch(`http://localhost:8000/api/admin/users/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) throw new Error("Failed to delete user");

      setUsers(users.filter((u) => u.users_id !== id));
    } catch (err) {
      console.error("Delete User Error:", err);
      setError(err.message);
    }
  };

  return (
    <div className="container mt-4">
      <h4>User Manager</h4>

      <form onSubmit={handleCreate} className="card p-3 mt-3">
        <h5>Create New User</h5>
        <div className="row g-2">
          <div className="col">
            <input
              type="email"
              name="email"
              placeholder="Email"
              value={newUser.email}
              onChange={handleChange}
              required
              className="form-control"
            />
          </div>

          {newUser.role === "admin" && (
            <div className="col">
              <input
                type="password"
                name="password"
                placeholder="Password"
                value={newUser.password}
                onChange={handleChange}
                required
                className="form-control"
              />
            </div>
          )}

          <div className="col">
            <select
              name="role"
              value={newUser.role}
              onChange={handleChange}
              className="form-select"
            >
              <option value="admin">Admin</option>
              <option value="client">Client</option>
            </select>
          </div>

          <div className="col-auto">
            <button className="btn btn-primary">Create</button>
          </div>
        </div>
      </form>

      {error && <div className="alert alert-danger mt-3">{error}</div>}

      <table className="table table-striped mt-3">
        <thead className="table-success">
          <tr>
            {/* <th>ID</th> */}
            <th style={{width:300}}>Email</th>
            <th style={{width:200}}>Role</th>
            <th style={{width:300}}>Actions </th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr><td colSpan="4">Loading...</td></tr>
          ) : users.length === 0 ? (
            <tr><td colSpan="4">No users found.</td></tr>
          ) : (
            users.map((user) => (
              <tr key={user.users_id}>
                {/* <td>{user.users_id}</td> */}
                <td>
                  {editUser?.users_id === user.users_id ? (
                    <input
                      value={editUser.email}
                      onChange={(e) =>
                        setEditUser({ ...editUser, email: e.target.value })
                      }
                      className="form-control"
                    />
                  ) : (
                    user.email
                  )}
                </td>
                <td>
                  {editUser?.users_id === user.users_id ? (
                    <select
                      value={editUser.role}
                      onChange={(e) =>
                        setEditUser({ ...editUser, role: e.target.value })
                      }
                      className="form-select"
                    >
                      <option value="admin">Admin</option>
                      <option value="client">Client</option>
                    </select>
                  ) : (
                    user.role
                  )}
                </td>
                <td>
                  {editUser?.users_id === user.users_id ? (
                    <>
                      <button
                        className="btn btn-success btn-sm me-1"
                        onClick={() => handleUpdate(editUser)}
                      >
                        Save
                      </button>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => setEditUser(null)}
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        className="btn btn-warning btn-sm me-1"
                        onClick={() => setEditUser(user)}
                      >
                        Edit
                      </button>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDelete(user.users_id)}
                      >
                        Delete
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export default UserManager;
