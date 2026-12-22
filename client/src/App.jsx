
import { useEffect, useState } from "react";

const api = async (url, options = {}) => {
  const response = await fetch(url, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Request failed");
  return data;
};

export default function App() {
  const [counts, setCounts] = useState({
    users: 0,
    policies: 0,
    agents: 0,
    carriers: 0,
    categories: 0
  });

  const [cpu, setCpu] = useState(null);
  const [username, setUsername] = useState("");
  const [search, setSearch] = useState(null);
  const [aggregate, setAggregate] = useState([]);
  const [messages, setMessages] = useState([]);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function refresh() {
    try {
      const [c, cpuData, m] = await Promise.all([
        api("/api/meta/counts"),
        api("/api/monitor/cpu"),
        api("/api/messages")
      ]);

      setCounts(c);
      setCpu(cpuData);
      setMessages(m);
    } catch (e) {
      setNotice(e.message);
    }
  }

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 5000);
    return () => clearInterval(id);
  }, []);

  async function upload(event) {
    event.preventDefault();

    const file = event.target.file.files[0];

    if (!file) {
      return setNotice("Choose a CSV or XLSX file first.");
    }

    const body = new FormData();
    body.append("file", file);

    setBusy(true);
    setNotice("");

    try {
      const result = await api("/api/upload", {
        method: "POST",
        body
      });

      setNotice(
        `Import finished: ${result.result.rows} rows, ${result.result.policies} policies, ${result.result.failed} failed.`
      );

      await refresh();
    } catch (e) {
      setNotice(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function findPolicies(event) {
    event.preventDefault();

    try {
      setSearch(
        await api(
          `/api/policies/search?username=${encodeURIComponent(username)}`
        )
      );
    } catch (e) {
      setNotice(e.message);
    }
  }

  async function loadAggregate() {
    try {
      setAggregate(await api("/api/policies/aggregate"));
    } catch (e) {
      setNotice(e.message);
    }
  }

  async function schedule(event) {
    event.preventDefault();

    const form = new FormData(event.currentTarget);

    try {
      await api("/api/messages/schedule", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          message: form.get("message"),
          day: form.get("day"),
          time: form.get("time")
        })
      });

      setNotice("Message scheduled successfully.");
      event.currentTarget.reset();
      await refresh();
    } catch (e) {
      setNotice(e.message);
    }
  }

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-icon">✦</span>
          <div>
            <b>CoverDesk</b>
            <small>INSURANCE ADMIN</small>
          </div>
        </div>

        {/* Only Overview menu item */}
        <div className="nav-label">WORKSPACE</div>

        <div className="nav-item active">
          <span>▦</span>
          Overview
        </div>

        <div className="sidebar-bottom">
          <div className="avatar">AD</div>
          <div>
            <b>Administrator</b>
            <small>System workspace</small>
          </div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <span className="crumb">Workspace</span>
            <span className="slash">/</span>
            <b>Overview</b>
          </div>

          <div className="top-right">
            <span className="live-dot"></span>
            System connected
            <div className="top-avatar">AD</div>
          </div>
        </header>

        <section className="content">
          <div className="page-heading">
            <div>
              <div className="eyebrow">MONDAY, YOUR WORKSPACE</div>
              <h1>
                Good day, Admin <span>✦</span>
              </h1>
              <p>
                Here’s what’s happening across your insurance portfolio.
              </p>
            </div>

            <button className="outline-btn" onClick={refresh}>
              ↻ &nbsp;Refresh data
            </button>
          </div>

          {notice && (
            <div className="notice">
              <span>{notice}</span>
              <button onClick={() => setNotice("")}>×</button>
            </div>
          )}

          <div className="stats">
            <Stat
              label="Total users"
              value={counts.users}
              icon="♙"
              color="blue"
              note="Registered customers"
            />

            <Stat
              label="Total policies"
              value={counts.policies}
              icon="▤"
              color="purple"
              note="Policies imported"
            />

            <Stat
              label="Insurance carriers"
              value={counts.carriers}
              icon="▣"
              color="green"
              note="Unique companies"
            />

            <Stat
              label="Policy categories"
              value={counts.categories}
              icon="◫"
              color="orange"
              note="Lines of business"
            />
          </div>

          <div className="grid-two">
            <section className="panel">
              <div className="panel-title">
                <div>
                  <h2>Import policy data</h2>
                  <p>
                    Upload your spreadsheet to populate the database.
                  </p>
                </div>
                <span className="panel-icon">⇧</span>
              </div>

              <form onSubmit={upload} className="upload-area">
                <div className="upload-symbol">↑</div>
                <b>Choose a CSV or Excel file</b>
                <span>CSV, XLSX or XLS · Maximum 20 MB</span>

                <input
                  name="file"
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  required
                />

                <button className="primary-btn" disabled={busy}>
                  {busy ? "Importing..." : "Upload and import"}
                </button>
              </form>

              <div className="helper">
                Records are processed in a separate Node.js worker thread.
              </div>
            </section>

            <section className="panel">
              <div className="panel-title">
                <div>
                  <h2>Policy lookup</h2>
                  <p>Find a customer's insurance policies.</p>
                </div>
                <span className="panel-icon purple-icon">⌕</span>
              </div>

              <form onSubmit={findPolicies} className="search-form">
                <label>Username / email address</label>

                <div className="input-row">
                  <input
                    value={username}
                    onChange={e => setUsername(e.target.value)}
                    placeholder="e.g. customer@email.com"
                  />

                  <button className="primary-btn">Search</button>
                </div>
              </form>

              {search && (
                <div className="result-box">
                  <b>
                    {search.user
                      ? `${search.user.firstName || ""} ${search.user.email || ""}`
                      : "No matching user"}
                  </b>

                  <span>{search.policies.length} policies found</span>

                  {search.policies.slice(0, 3).map(p => (
                    <small key={p._id}>
                      {p.policyNumber} ·{" "}
                      {p.carrierId?.companyName || "Carrier N/A"}
                    </small>
                  ))}
                </div>
              )}
            </section>
          </div>

          <section className="panel aggregate-panel">
            <div className="panel-title">
              <div>
                <h2>Policies by customer</h2>
                <p>
                  Aggregated policy records grouped by user.
                </p>
              </div>

              <button className="outline-btn" onClick={loadAggregate}>
                View aggregation →
              </button>
            </div>

            {aggregate.length > 0 ? (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>CUSTOMER</th>
                      <th>EMAIL</th>
                      <th>POLICIES</th>
                    </tr>
                  </thead>

                  <tbody>
                    {aggregate.map(row => (
                      <tr key={row.userId}>
                        <td>{row.firstName || "—"}</td>
                        <td>{row.email || "—"}</td>
                        <td>
                          <span className="count-pill">
                            {row.policyCount}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="empty-state">
                No aggregation loaded yet. Select “View aggregation” to fetch grouped policy data.
              </div>
            )}
          </section>

          <div className="grid-two bottom-grid">
            <section className="panel">
              <div className="panel-title">
                <div>
                  <h2>Schedule a message</h2>
                  <p>
                    Save a message for a future date and time.
                  </p>
                </div>
                <span className="panel-icon orange-icon">◷</span>
              </div>

              <form className="schedule-form" onSubmit={schedule}>
                <label>Message</label>

                <textarea
                  name="message"
                  placeholder="Type your scheduled message..."
                  required
                />

                <div className="date-row">
                  <div>
                    <label>Day</label>
                    <input name="day" type="date" required />
                  </div>

                  <div>
                    <label>Time</label>
                    <input name="time" type="time" required />
                  </div>
                </div>

                <button className="primary-btn">
                  Schedule message
                </button>
              </form>

              <div className="message-list">
                {messages.slice(0, 3).map(m => (
                  <div className="message-row" key={m._id}>
                    <span>{m.message}</span>
                    <em className={m.status}>{m.status}</em>
                  </div>
                ))}
              </div>
            </section>

            <section className="panel">
              <div className="panel-title">
                <div>
                  <h2>Server health</h2>
                  <p>Live system CPU usage snapshot.</p>
                </div>
                <span className="panel-icon green-icon">⌁</span>
              </div>

              <div className="cpu-card">
                <div className="cpu-number">
                  {cpu ? `${cpu.usagePercent}%` : "—"}
                </div>

                <span className="cpu-label">
                  SYSTEM CPU UTILIZATION
                </span>

                <div className="progress">
                  <div
                    style={{
                      width: `${Math.min(
                        cpu?.usagePercent || 0,
                        100
                      )}%`
                    }}
                  />
                </div>

                <div className="cpu-foot">
                  <span>0%</span>
                  <b>Restart threshold: 70%</b>
                  <span>100%</span>
                </div>

                <div className="health-status">
                  <span
                    className={
                      cpu?.status === "high"
                        ? "warning-dot"
                        : "live-dot"
                    }
                  ></span>

                  {cpu?.status === "high"
                    ? "High CPU usage"
                    : "Monitoring active"}
                </div>
              </div>

              <div className="helper">
                Automatic restart requires running the API under PM2 or another process manager.
              </div>
            </section>
          </div>

          <footer>
            CoverDesk Admin · JavaScript assessment starter · API powered by Node.js & MongoDB
          </footer>
        </section>
      </main>
    </div>
  );
}

function Stat({ label, value, icon, color, note }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${color}`}>{icon}</div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">
        {Number(value).toLocaleString()}
      </div>
      <div className="stat-note">{note}</div>
    </div>
  );
}
