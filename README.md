# Pulse Analytics Dashboard

A responsive analytical dashboard built with HTML, CSS, and vanilla JavaScript. It uses a deterministic set of 10,000 synthetic sales records to demonstrate KPI cards, filters, charts, dark mode, and CSV export.

## Features

- 10,000 seeded synthetic records
- Revenue, active customer, conversion, and average order value KPIs
- Region, channel, and reporting-period filters
- Monthly revenue and customer-growth charts
- Revenue distribution by region
- Sales contribution by acquisition channel
- Light and dark themes
- Filtered CSV report export
- Responsive desktop, tablet, and mobile layouts

## Run locally

Open `index.html` directly in a browser.

Alternatively, serve the project from PowerShell:

```powershell
python -m http.server 4173
```

Then open `http://localhost:4173`.

> Python may not be available on every Windows installation. Any static HTTP server can serve this project.

## Project files

| File | Purpose |
|---|---|
| `index.html` | Dashboard structure and UI controls |
| `styles.css` | Layout, theme, responsive styles, and chart presentation |
| `app.js` | Synthetic data generation, filtering, calculations, and rendering |

## Synthetic data

The data generator uses a fixed seed, so each page load produces the same 10,000 records. Each record contains:

- Record ID
- Region
- Sales channel
- Month
- Revenue
- Order value
- Conversion status
- Customer marker

The available regions are:

- North America
- Europe
- Asia Pacific
- Latin America
- Middle East & Africa

The available channels are:

- Direct
- Organic
- Paid Search
- Social
- Referral

## Dashboard behavior

### Filters

- **Region** filters records by geographic market.
- **Channel** filters records by acquisition source.
- **Period** shows the last 12, 6, or 3 synthetic months.

All KPI values and chart panels update together after a filter changes.

### Dark mode

Select the sun icon in the header to toggle the dashboard theme.

### CSV export

Select **Export report** to download the currently filtered records as `pulse-analytics-report.csv`.

The exported columns are:

```text
id,region,channel,month,revenue,orderValue,converted
```

## Customization

Update the constants at the top of `app.js` to change regions or channels:

```javascript
const regions = ["North America", "Europe", "Asia Pacific"];
const channels = ["Direct", "Organic", "Paid Search"];
```

Change the record count in `app.js`:

```javascript
Array.from({ length: 10000 }, (_, i) => {
```

Use the CSS variables in `styles.css` to change the dashboard color palette:

```css
:root {
  --blue: #5b77f4;
  --green: #19a974;
  --purple: #8a67df;
}
```
