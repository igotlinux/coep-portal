"use client";

export default function ReportsTab({ stats }) {
  const r = stats?.reports || {};
  return (
    <div className="stack">
      <div className="admin-stats">
        <div className="card">
          <div className="muted small">Registered students</div>
          <div className="stat">{stats.students}</div>
          <div className="small muted" style={{ marginTop: 4 }}>
            {stats.incompleteProfiles} incomplete
          </div>
        </div>
        <div className="card">
          <div className="muted small">Internships</div>
          <div className="stat">{stats.opportunities}</div>
        </div>
        <div className="card">
          <div className="muted small">Interested entries</div>
          <div className="stat">{stats.applications}</div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card stack-sm">
          <h2>Students by branch</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Branch</th>
                  <th>Count</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(r.byBranch || {}).map(([k, v]) => (
                  <tr key={k}>
                    <td>{k}</td>
                    <td>{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="stack">
          <div className="card stack-sm">
            <h2>Students by academic year</h2>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Year</th>
                    <th>Count</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(r.byYear || {}).map(([k, v]) => (
                    <tr key={k}>
                      <td>{k}</td>
                      <td>{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card stack-sm">
          <h2>Applications per company</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Applications</th>
                </tr>
              </thead>
              <tbody>
                {Object.keys(r.appsByCompany || {}).length === 0 ? (
                  <tr>
                    <td colSpan={2} className="muted">
                      No applications yet.
                    </td>
                  </tr>
                ) : (
                  Object.entries(r.appsByCompany || {}).map(([k, v]) => (
                    <tr key={k}>
                      <td>{k}</td>
                      <td>{v}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card stack-sm">
          <h2>Internship roles by status</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Status</th>
                  <th>Count</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(r.oppsByStatus || {}).map(([k, v]) => (
                  <tr key={k}>
                    <td style={{ textTransform: "capitalize" }}>{k}</td>
                    <td>{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
