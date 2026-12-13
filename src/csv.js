function parseCsv(text) {
  const rows = [];
  let row = [], field = "", inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"') {
      if (inQuotes && text[i + 1] === '"') { field += '"'; i++; }
      else inQuotes = !inQuotes;
    } else if (char === "," && !inQuotes) { row.push(field.trim()); field = ""; }
    else if ((char === "\n" || char === "\r") && !inQuotes) {
      if (char === "\r" && text[i + 1] === "\n") i++;
      row.push(field.trim()); if (row.some(v => v !== "")) rows.push(row);
      row = []; field = "";
    } else field += char;
  }
  row.push(field.trim()); if (row.some(v => v !== "")) rows.push(row);
  if (inQuotes) throw new Error("CSV has an unmatched quotation mark.");
  return rows;
}
function normalizeHeader(header) {
  return String(header).replace(/^\uFEFF/, "").trim().toLowerCase()
    .replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
}
function findKey(headers, candidates) { return candidates.find(k => headers.includes(k)); }
function getText(row, headers, candidates) {
  const key = findKey(headers, candidates);
  return key ? String(row[headers.indexOf(key)] || "").trim() : "";
}
function getNumber(row, headers, candidates, required = false) {
  const key = findKey(headers, candidates);
  if (!key) {
    if (required) throw new Error(`Missing required CSV column. Expected one of: ${candidates.join(", ")}`);
    return null;
  }
  const raw = row[headers.indexOf(key)];
  if (raw === undefined || raw === "") {
    if (required) throw new Error(`Required value is blank in column "${key}".`);
    return null;
  }
  const value = Number(String(raw).replace(/[$,\s]/g, ""));
  if (!Number.isFinite(value)) throw new Error(`Invalid number "${raw}" in column "${key}".`);
  return value;
}
function validateDate(value, label, rowNumber) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error(`Row ${rowNumber}: ${label} must use YYYY-MM-DD. Received "${value}".`);
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) throw new Error(`Row ${rowNumber}: "${value}" is not a valid date.`);
  return value;
}
function daysBetween(start, end) {
  return Math.round((new Date(`${end}T00:00:00Z`) - new Date(`${start}T00:00:00Z`)) / 86400000) + 1;
}
function parseBillsCsv(csvText) {
  const rows = parseCsv(csvText);
  if (rows.length < 2) throw new Error("CSV must include a header row and at least one data row.");
  const headers = rows[0].map(normalizeHeader), output = [];
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i], rowNumber = i + 1;
    const start = validateDate(getText(row, headers, ["period_start","start_date","billing_start","service_period_start"]), "period start", rowNumber);
    const end = validateDate(getText(row, headers, ["period_end","end_date","billing_end","service_period_end"]), "period end", rowNumber);
    const days = getNumber(row, headers, ["billing_days","period_days","number_of_days","days"]) ?? daysBetween(start, end);
    const kwh = getNumber(row, headers, ["electricity_kwh","total_electric_usage_kwh","total_electric_usage","kwh","usage_kwh","electric_usage_kwh"], true);
    const chargeKey = findKey(headers, ["current_charges","current_charge","electric_current_charges","electric_charges","total_electric_charges","total_charges","bill_cost","bill_amount","total_bill","total_amount"]);
    if (!chargeKey) throw new Error("Could not find the bill-cost column. Rename the column containing this period's electricity charges to current_charges. Do not use a previous balance or total amount due that includes old charges.");
    const charges = getNumber(row, headers, [chargeKey], true);
    if (days <= 0 || days > 100) throw new Error(`Row ${rowNumber}: billing days must be between 1 and 100.`);
    if (kwh < 0 || charges < 0) throw new Error(`Row ${rowNumber}: kWh and current charges cannot be negative.`);
    if (end < start) throw new Error(`Row ${rowNumber}: period end is before period start.`);
    output.push({
      due_date: getText(row, headers, ["due_date"]) || null,
      period_start: start, period_end: end, billing_days: days,
      current_charges: charges, electricity_kwh: kwh,
      gas_usage_ccf: getNumber(row, headers, ["gas_usage_ccf","total_gas_usage_ccf"]),
      average_temperature_f: getNumber(row, headers, ["average_temperature_f"]),
      heating_degree_days: getNumber(row, headers, ["heating_degree_days"]),
      cooling_degree_days: getNumber(row, headers, ["cooling_degree_days"])
    });
  }
  return output;
}
module.exports = { parseBillsCsv };
