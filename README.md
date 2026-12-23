# Shoplytics — E-commerce Order Analytics

Shoplytics is a responsive, browser-based analytics dashboard for exploring e-commerce order activity. It is implemented with vanilla HTML, CSS, and JavaScript and requires no build step, package installation, or external service.

> **Demo data:** The dashboard uses 10,000 deterministic synthetic orders. It does not connect to a store, database, or live commerce platform.

## Run locally

The order dashboard loads `orders.csv`, so open it through a local HTTP server rather than directly as a `file://` page. For a local server, run:

```text
python -m http.server 4173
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

The `scripts/generate_orders.ps1` generator uses a fixed random seed and the synthetic customer dataset to create 10,000 orders in `orders.csv`. The dashboard and Spark loader use this same dataset. Order dates span the 30 days through December 22, 2026.

Because this is sample data, the customer names, orders, KPI values, and trends are not real business information. The charts and filters operate entirely in the browser.

## Project files

| File | Responsibility |
|---|---|
| `index.html` | Dashboard layout, controls, and chart/table containers |
| `styles.css` | Visual theme, chart presentation, and responsive styles |
| `app.js` | CSV loading, filtering, KPI calculations, rendering, and CSV export |
| `orders.csv` | 10,000 synthetic orders used by both the dashboard and Spark |
| `README.md` | Usage and dashboard reference |

## Customization

Edit the product, channel, payment, and status values in `scripts\generate_orders.ps1` to adjust the generated data. The row count is set by `$count`. Theme and layout colors are defined as CSS custom properties at the top of `styles.css`.

## Customer analytics demo

This repository also includes a separate customer analytics dashboard and a reproducible 10,000-record synthetic customer dataset:

- Open `customers_analytics_dashboard.html` through a local web server (it loads `customers_10000.csv` with `fetch`).
- Read [the customer analytics guide](docs/customer-analytics.md) for run instructions, data fields, and metric definitions.
- Recreate the dataset with `powershell -ExecutionPolicy Bypass -File scripts\generate_customers.ps1`.
- Run the PySpark summaries with `python -m pip install -r requirements.txt` followed by `python spark_customer_analytics.py` (Java 17 required).

## Local PySpark order viewer

Install Java 17 and Python 3.10+, then install PySpark with `python -m pip install -r requirements.txt`. Generate the shared order data and launch the long-running Spark session:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\generate_orders.ps1
python load_orders.py
```

The loader uses `local[*]`, eight shuffle partitions, an explicit 17-column schema, and caches `orders.csv` as the `orders` DataFrame and SQL temp view. It verifies all 10,000 rows, prints the schema and sample records, and runs revenue aggregations by category and customer ID in the `category-revenue` and `customer-revenue` job groups for inspection in Spark UI. It then leaves Spark running so the UI remains available at the URL printed by the script (normally `http://localhost:4040`). Press Ctrl+C in the terminal to stop the session. Use `python load_orders.py --no-keep-alive` for a one-off check.

## Multi-file ShopKart PySpark exercise

To generate related CSV and JSONL inputs matching the multi-file Spark exercise, run:

```powershell
python generate_shopkart_data.py
python load_shopkart_data.py
```

The generator creates `shopkart_data/` with 10,000 typed orders, related order items, customers, products, and JSON Lines events. The loader applies an explicit schema to orders, infers the other CSV schemas, reads the events as JSON, creates the small example DataFrame, and prints schemas, sample orders, and row counts. It keeps the Spark UI alive by default; use `python load_shopkart_data.py --no-keep-alive` for a one-off run.
