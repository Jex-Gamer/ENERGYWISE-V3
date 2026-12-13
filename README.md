# ENERGYWISE V5 — Appliance-aware household energy analysis

ENERGYWISE is a Node.js web application with two sections:

1. **Energy Usage & Statistics** — charts, descriptive statistics, correlations, regression, anomaly screening, and an exploratory estimate.
2. **AI Hidden Waste Analyzer** — evidence-linked pattern detection, possible explanations, recommended investigations, and carefully qualified potential cost impact.

## Public website deployment (share with teammates)

This project is ready to deploy as a Node web service on Render.

1. Create a GitHub repository and upload the contents of this `ENERGYWISE` folder to its root. Do not upload real utility bills or personal information.
2. Sign in to Render and choose **New → Blueprint** (or **New → Web Service**).
3. Connect the GitHub repository. If using Blueprint, Render reads `render.yaml` automatically. If creating a Web Service manually, select **Node**, set build command to `npm install`, and start command to `npm start`.
4. Deploy. Render will provide a public HTTPS URL such as `https://your-service-name.onrender.com`.
5. Open that URL and share it with teammates. They can load the synthetic demo dataset or import their own CSV.

The free Render service may sleep when idle and take a little time to wake up. A public URL is created only after you deploy it from your own hosting account; this ZIP does not itself publish a live website.

## Team access and privacy model

- Each browser gets a separate random workspace ID.
- Imported CSV text is saved in that browser's local storage so it can be restored after a page refresh or server restart.
- The server keeps the active analysis records in memory only; it does not write user bills to a shared JSON file or database.
- Teammates who open the same public URL do **not** see one another's imported bills. They can independently load the synthetic demo data or import their own data.
- The CSV is sent to the ENERGYWISE server for analysis while the page is in use. Use the HTTPS Render URL, and do not upload account numbers, names, street addresses, or other sensitive information.
- This is a prototype workspace separation mechanism, not account-based authentication. It is suitable for a team demonstration with non-sensitive or synthetic data, not for storing confidential customer records.
- Clearing browser site data removes that browser's saved CSV. Server restarts clear in-memory workspaces, but the browser can restore its own last imported CSV when it reconnects.

## Run locally

Requirements: Node.js LTS (Node 22+ recommended).

```bash
npm install
npm start
```

Open `http://localhost:3000`. Keep the terminal open while using the app; stop it with `Ctrl+C`.

## Try the demo

Click **Load demo data**. The included 12-month dataset is synthetic and clearly intended for demonstrating charts and analysis. It is not real household usage data and must not be used as research evidence.

## Import your own CSV

Use one row per billing period and these required column names:

```csv
period_start,period_end,billing_days,current_charges,electricity_kwh
```

Optional columns: `due_date`, `gas_usage_ccf`, `average_temperature_f`, `heating_degree_days`, `cooling_degree_days`.

- Dates must be actual dates formatted `YYYY-MM-DD`, with the correct year.
- `billing_days` must be positive.
- `current_charges` means the current bill's charges, not a previous balance plus current amount due.
- `electricity_kwh` is total electric use for that billing period.
- Use numeric values without units.
- Do not include account numbers, names, addresses, meter numbers, or other personal information.

## How the Hidden Waste Analyzer works

This version uses an **explainable local inference engine**, not a remote generative-AI model. It combines robust statistical screening, recent-period trend comparisons, cost-per-kWh comparisons, and energy-efficiency rules. It does not send bills to an external AI provider and does not require an API key. The rules are transparent so a student can explain why each finding appeared.

- **Unusually high consumption:** finds billing periods above the upper IQR screening boundary using kWh/day, so different bill lengths are comparable. It estimates usage above the household median daily-use baseline.
- **Recent upward shift:** compares the latest three billing periods with the three immediately before them when enough records exist.
- **Electricity cost intensity:** checks whether charges per kWh have increased. This can indicate a rate/fee change rather than energy waste.
- **Data-gap finding:** explains why monthly totals cannot identify standby loads or individual appliances.

Potential cost impact is an illustrative comparison, not guaranteed savings. Monthly bill totals cannot reveal hourly baseload, overnight patterns, appliance-level consumption, or the cause of an increase. A finding does not identify an appliance or establish causation.

## Research next step

Create a separate synthetic test copy of the real dataset, inject known +20%, +40%, and +60% usage increases into selected billing periods, and measure detection precision, recall, and false-positive rate. Keep synthetic rows separate from real bills and label them clearly. Additional weather data, hourly usage, and appliance measurements would make the investigation stronger.

## Troubleshooting

- `node is not recognized`: close and reopen Command Prompt after installing Node.js; verify Add to PATH was selected.
- Port 3000 is in use: set `PORT=3001` before `npm start`, then open `http://localhost:3001`.
- Blank charts: check internet access for the Chart.js CDN.
- Date import errors: use actual `YYYY-MM-DD` dates with correct years.


## V5 additions
- Appliance inventory with annual kWh, quantity, rated input watts, model, source, and notes.
- Appliance inventory CSV import and downloadable template.
- Known annual energy and indicative annual cost based on the imported bill-derived average cost per kWh. Unknown annual kWh is not invented.
- Local Isolation Forest anomaly scoring over daily-normalized kWh and bill cost per kWh, shown alongside the existing IQR and robust-Z screens. This is a small-sample exploratory detector, not a trained household-specific neural network.
- Bill CSV importer recognizes common aliases for electricity usage and bill charges. For accurate cost, use the current-period electricity charges column (not prior balance or total amount due).
- Starter appliance records are prefilled for the user's listed devices: refrigerator (653 kWh/year), microwave (1650 W input only), washer (IMEF/IWF only), dryer (awaiting verified data), and TV (proxy model not verified). These are editable local-browser entries.

### AI / model transparency
The anomaly detector includes a local Isolation Forest algorithm and the recommendations remain deterministic, explainable rules based on the bill data. There is no external generative-AI service, API key, or chatbot. Do not describe rule-generated recommendations as LLM-generated responses.
