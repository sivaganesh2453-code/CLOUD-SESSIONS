# Customer analytics dashboard

## What is included

- `customers_10000.csv`: 10,000 deterministic, fictional customer records.
- `orders.csv`: 10,000 synthetic orders shared by the order dashboard and PySpark.
- `customers_analytics_dashboard.html`: responsive dashboard entry point.
- `customer-dashboard.js` and `customer-dashboard.css`: filtering, metrics, charts, table, and export.
- `scripts/generate_customers.ps1`: PowerShell generator for recreating the CSV.
- `scripts/generate_orders.ps1`: generator for the shared synthetic order CSV.
- `load_orders.py`: typed, cached PySpark order loader that keeps the Spark UI alive.
- `spark_customer_analytics.py`: PySpark summaries for the synthetic customer CSV.

## Run locally

The dashboard fetches its CSV so it must be opened through a local HTTP server rather than directly as a `file://` page. From the repository root, run:

```powershell
python -m http.server 4173
```

Open `http://localhost:4173/customers_analytics_dashboard.html`. The order dashboard is at `http://localhost:4173/`.

## Shared synthetic orders and Spark UI

Generate the order CSV from the customer seed file:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\generate_orders.ps1
```

The resulting `orders.csv` has 10,000 rows and 17 columns. It includes order/customer identifiers, product/category, channel/status, age in days, totals, repeat-customer flag, quantity, payment method, order date, and shipping location. Its fixed seed makes regeneration repeatable. Both the browser dashboard and the Spark loader read this same CSV.

After installing Java 17, Python 3.10+, and `requirements.txt`, run:

```powershell
python load_orders.py
```

The script loads a typed `orders` DataFrame, parses `order_date` as a date, caches and counts the 10,000 rows, and prints the schema/sample/status and revenue summaries. Revenue aggregations by product category and customer ID run in the `category-revenue` and `customer-revenue` Spark job groups. The customer aggregation displays the 20 highest-revenue customers. The script then keeps the Spark session alive. Open the Spark UI URL printed by the script (normally [http://localhost:4040](http://localhost:4040)) and press Ctrl+C in the terminal when finished. Use `python load_orders.py --no-keep-alive` to exit after the checks.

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

## PySpark analysis

For a local run, install Java 17 and Python 3.10 or later, then install the project dependency:

```powershell
python -m pip install -r requirements.txt
python spark_customer_analytics.py
```

The script uses `local[*]` to run with local cores and configures eight shuffle partitions. It reads the CSV with an explicit schema and prints overall customer metrics plus summaries by segment, acquisition channel, and sign-up month. Pass `--csv path\to\customers_10000.csv` to use a different copy. The Spark UI is available at [http://localhost:4040](http://localhost:4040) while the Spark session is running.

In Google Colab, install PySpark, upload `load_orders.py` and `orders.csv` to the runtime, then run:

```text
!pip install pyspark
!python load_orders.py --csv /content/orders.csv --no-keep-alive
```

The local run keeps the session open by default; `--no-keep-alive` is convenient in Colab.

## Multi-file ShopKart Spark exercise

For the related CSV and JSONL example, generate the input files and start its loader:

```powershell
python generate_shopkart_data.py
python load_shopkart_data.py
```

This creates `shopkart_data/orders.csv` (10,000 rows with integer IDs and ISO dates), `order_items.csv`, `customers.csv`, `products.csv`, and `events.jsonl`. The loader uses an explicit `StructType` for orders, `inferSchema=True` for the other CSV tables, reads JSON Lines events, creates the two-row `small` DataFrame, then prints the orders schema and three example rows along with row counts for orders, items, customers, products, and events. Use `--data-dir path\to\shopkart_data` to load another directory or `--no-keep-alive` to exit after the checks.
