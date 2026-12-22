# Shoplytics — E-commerce Order Analytics

Shoplytics is a responsive, browser-based analytics dashboard for exploring e-commerce order activity. It is implemented with vanilla HTML, CSS, and JavaScript and requires no build step, package installation, or external service.

> **Demo data:** The dashboard uses 10,000 deterministic synthetic orders. It does not connect to a store, database, or live commerce platform.

## Run locally

Open `index.html` in a modern browser. For a local HTTP server on Windows, run:

```powershell
py -m http.server 4173
```

Then visit `http://localhost:4173`. Any static file server can be used instead.

## Dashboard features

- **Summary KPIs:** net revenue, total orders, average order value, and repeat-purchase rate.
- **Sales performance:** a chart of revenue and order volume over the selected date range.
- **Order status:** a breakdown of orders by completion, processing, shipping, cancellation, and refund status.
- **Top categories:** revenue contribution from Electronics, Apparel, Home & Living, Beauty, and Sports.
- **Sales channels:** revenue contribution from the online store, marketplace, retail, and social channels.
- **Recent orders:** a table showing the latest matching orders.
- **Filters:** date range, channel, order status, and text search.
- **Export:** download the currently filtered orders as a CSV file.
- **Display:** responsive layout with a dark-theme toggle.

## Filters and export

The date filter selects synthetic orders from the last 7, 14, or 30 days. Channel and status filters can be combined with the date filter. Search matches order ID, customer name, and category. **Reset filters** restores the default view.

**Export** downloads the matching records to `shoplytics-orders.csv`. The export includes these columns:

```text
id, customer, category, channel, status, day, total, repeat
```

## KPI definitions

- **Net revenue:** sum of order totals for `Completed` and `Shipped` orders.
- **Total orders:** count of all orders matching the selected filters, including cancelled and refunded orders.
- **Average order value:** net revenue divided by the number of `Completed` and `Shipped` orders. It is zero when there are no such orders.
- **Repeat purchase:** percentage of matching orders whose synthetic `repeat` marker is true.

The percentage-change labels beside the KPIs are illustrative demo values; they are not calculated from a historical comparison dataset.

## Synthetic order data

The data generator in `app.js` uses a fixed random seed, so a page reload produces the same 10,000 records. Each record has an order ID, one of eight sample customer names, a product category, sales channel, status, age in days, total, and repeat-customer marker. Order age is generated within the last 30 days.

Because this is sample data, the customer names, orders, KPI values, and trends are not real business information. The charts and filters operate entirely in the browser.

## Project files

| File | Responsibility |
|---|---|
| `index.html` | Dashboard layout, controls, and chart/table containers |
| `styles.css` | Visual theme, chart presentation, and responsive styles |
| `app.js` | Seeded data generation, filtering, KPI calculations, rendering, and CSV export |
| `README.md` | Usage and dashboard reference |

## Customization

Edit the `categories`, `channels`, `statuses`, and `customerNames` arrays near the top of `app.js` to adjust the synthetic dimensions. The number of generated orders is set in `Array.from({ length: 10000 }, ...)`. Theme and layout colors are defined as CSS custom properties at the top of `styles.css`.

## Customer analytics demo

This repository also includes a separate customer analytics dashboard and a reproducible 10,000-record synthetic customer dataset:

- Open `customers_analytics_dashboard.html` through a local web server (it loads `customers_10000.csv` with `fetch`).
- Read [the customer analytics guide](docs/customer-analytics.md) for run instructions, data fields, and metric definitions.
- Recreate the dataset with `powershell -ExecutionPolicy Bypass -File scripts\generate_customers.ps1`.
- Run the PySpark summaries with `python -m pip install -r requirements.txt` followed by `python spark_customer_analytics.py` (Java 17 required).
