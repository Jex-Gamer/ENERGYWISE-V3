const express = require("express");
const path = require("node:path");
const { parseBillsCsv } = require("./src/csv");
const { analyzeBills } = require("./src/analyzer");

const app = express();
const PORT = process.env.PORT || 3000;
// Each browser gets a separate workspace. Nothing is written to a shared server file.
// The browser keeps its own CSV locally and restores it after refresh/reconnect.
const workspaces = new Map();

app.disable("x-powered-by");
app.use(express.json({ limit: "2mb" }));
app.use(express.static(path.join(__dirname, "public")));

function workspaceId(req, res) {
  const id = req.get("x-workspace-id") || "";
  if (!/^[a-f0-9-]{36}$/i.test(id)) {
    res.status(400).json({ error: "A valid browser workspace is required. Refresh the page and try again." });
    return null;
  }
  if (!workspaces.has(id)) workspaces.set(id, []);
  return id;
}

app.get("/api/health", (req, res) => {
  res.json({ ok: true, app: "ENERGYWISE", version: "5.0.0", version: "5.0.0", mode: "isolated-browser-workspaces" });
});

app.get("/api/bills", (req, res) => {
  const id = workspaceId(req, res);
  if (id) res.json({ bills: workspaces.get(id) });
});

app.get("/api/analysis", (req, res) => {
  const id = workspaceId(req, res);
  if (!id) return;
  const bills = workspaces.get(id);
  if (bills.length < 3) return res.status(400).json({ error: "Load a demonstration dataset or import at least 3 valid billing records.", recordCount: bills.length });
  try { res.json(analyzeBills(bills)); }
  catch (error) { res.status(400).json({ error: error.message }); }
});

app.post("/api/import", (req, res) => {
  const id = workspaceId(req, res);
  if (!id) return;
  const csv = req.body && req.body.csv;
  if (typeof csv !== "string" || !csv.trim()) return res.status(400).json({ error: "No CSV text was received." });
  try {
    const incoming = parseBillsCsv(csv);
    if (incoming.length < 3) return res.status(400).json({ error: "The CSV must contain at least 3 valid bill rows." });
    const existing = workspaces.get(id);
    const byPeriod = new Map(existing.map(b => [`${b.period_start}|${b.period_end}`, b]));
    for (const bill of incoming) byPeriod.set(`${bill.period_start}|${bill.period_end}`, bill);
    const merged = [...byPeriod.values()].sort((a, b) => a.period_start.localeCompare(b.period_start));
    workspaces.set(id, merged);
    res.json({ message: `Imported ${incoming.length} rows into this browser workspace. ${merged.length} unique billing periods are available.`, imported: incoming.length, totalRecords: merged.length });
  } catch (error) { res.status(400).json({ error: error.message }); }
});

app.post("/api/restore", (req, res) => {
  const id = workspaceId(req, res);
  if (!id) return;
  const csv = req.body && req.body.csv;
  if (typeof csv !== "string" || !csv.trim()) return res.json({ restored: false, totalRecords: 0 });
  try {
    const bills = parseBillsCsv(csv);
    if (bills.length < 3) return res.json({ restored: false, totalRecords: 0 });
    workspaces.set(id, bills.sort((a, b) => a.period_start.localeCompare(b.period_start)));
    res.json({ restored: true, totalRecords: bills.length });
  } catch { res.json({ restored: false, totalRecords: 0 }); }
});

app.delete("/api/bills", (req, res) => {
  const id = workspaceId(req, res);
  if (!id) return;
  workspaces.set(id, []);
  res.json({ message: "This browser workspace was cleared." });
});


app.listen(PORT, "0.0.0.0", () => console.log(`ENERGYWISE is running on port ${PORT}`));
