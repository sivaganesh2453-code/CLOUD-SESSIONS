# Customer analytics dashboard

## What is included

- `customers_10000.csv`: 10,000 deterministic, fictional customer records.
- `customers_analytics_dashboard.html`: responsive dashboard entry point.
- `customer-dashboard.js` and `customer-dashboard.css`: filtering, metrics, charts, table, and export.
- `scripts/generate_customers.ps1`: PowerShell generator for recreating the CSV.

## Run locally

The dashboard fetches its CSV so it must be opened through a local HTTP server rather than directly as a `file://` page. From the repository root, run:

```powershell
py -m http.server 4173
```

Open `http://localhost:4173/customers_analytics_dashboard.html`. The existing order dashboard remains available at `http://localhost:4173/`.

## Dataset fields

| Field | Description |
|---|---|
| `customer_id` | Stable synthetic identifier (`CUST-000001` through `CUST-010000`) |
| `first_name`, `last_name` | Fictional names selected from a fixed sample |
| `email` | Placeholder address on the reserved `example.com` domain |
| `age` | Synthetic age from 18 to 75 |
| `city`, `country` | Synthetic market selected from the included location list |
| `signup_date` | Sign-up date in the two years ending December 15, 2026 |
| `acquisition_channel` | One of six synthetic acquisition sources |
| `segment` | `New` (1 order), `Returning` (2–9), or `VIP` (10 or more) |
| `orders_count` | Synthetic order count, capped at 35 |
| `lifetime_value` | Synthetic cumulative customer spend in USD |
| `last_purchase_date` | Synthetic purchase date on or after sign-up |
| `satisfaction_score` | Synthetic score from 2.50 to 5.00 |

## Dashboard metrics and interactions

- **Total customers** counts the filtered records.
- **Lifetime value** sums the filtered customers' synthetic lifetime values.
- **Repeat customers** is the share of filtered customers with more than one order.
- **Average satisfaction** is the arithmetic mean of the filtered satisfaction scores.
- Charts recalculate for the current segment, country, and text-search filters.
- The **Full dataset** link downloads the complete CSV. **Export filtered** downloads only matching customers.

All records are generated from a fixed random seed and are not real people or business data. The dashboard works locally in the browser and sends no data to a service.

To recreate the data file:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\generate_customers.ps1
```
