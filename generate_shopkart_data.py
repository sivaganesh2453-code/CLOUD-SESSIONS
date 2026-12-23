"""Generate a reproducible multi-file ShopKart dataset for PySpark exercises."""

import csv
import json
import random
from datetime import date, datetime, time, timedelta, timezone
from pathlib import Path


ROOT = Path(__file__).resolve().parent
DATA_DIR = ROOT / "shopkart_data"
SEED = 260623
ORDER_COUNT = 10_000
CUSTOMER_COUNT = 5_000
PRODUCT_COUNT = 50
ANCHOR_DATE = date(2026, 12, 23)


def write_csv(path: Path, fieldnames: list[str], rows: list[dict]) -> None:
    with path.open("w", newline="", encoding="utf-8") as output:
        writer = csv.DictWriter(output, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)


def main() -> None:
    randomizer = random.Random(SEED)
    DATA_DIR.mkdir(parents=True, exist_ok=True)

    customers = [
        {
            "customer_id": customer_id,
            "customer_name": f"Customer {customer_id:05d}",
            "email": f"customer{customer_id:05d}@example.com",
            "city": randomizer.choice(
                ["Toronto", "London", "Sydney", "Chicago", "Singapore", "Mumbai"]
            ),
            "signup_date": (ANCHOR_DATE - timedelta(days=randomizer.randint(1, 900))).isoformat(),
        }
        for customer_id in range(1, CUSTOMER_COUNT + 1)
    ]
    products = [
        {
            "product_id": product_id,
            "product_name": f"Product {product_id:03d}",
            "category": randomizer.choice(
                ["Electronics", "Apparel", "Home", "Beauty", "Sports"]
            ),
            "unit_price": f"{randomizer.uniform(8, 500):.2f}",
            "active": randomizer.choice(["true", "false"]),
        }
        for product_id in range(1, PRODUCT_COUNT + 1)
    ]
    orders = []
    order_items = []
    events = []
    statuses = ["Completed", "Shipped", "Processing", "Cancelled", "Refunded"]
    channels = ["web", "app", "retail", "marketplace"]
    event_types = ["order_viewed", "order_placed", "payment_processed"]

    for order_id in range(1, ORDER_COUNT + 1):
        customer_id = randomizer.randint(1, CUSTOMER_COUNT)
        order_date = ANCHOR_DATE - timedelta(days=randomizer.randint(0, 364))
        channel = randomizer.choice(channels)
        status = randomizer.choices(
            statuses, weights=[66, 14, 10, 6, 4], k=1
        )[0]
        orders.append(
            {
                "order_id": order_id,
                "customer_id": customer_id,
                "order_date": order_date.isoformat(),
                "status": status,
                "channel": channel,
            }
        )

        for _ in range(randomizer.randint(1, 4)):
            product = randomizer.choice(products)
            order_items.append(
                {
                    "order_item_id": len(order_items) + 1,
                    "order_id": order_id,
                    "product_id": product["product_id"],
                    "quantity": randomizer.randint(1, 5),
                    "unit_price": product["unit_price"],
                }
            )

        for event_type in event_types:
            occurred_at = datetime.combine(
                order_date,
                time(
                    randomizer.randint(0, 23),
                    randomizer.randint(0, 59),
                    tzinfo=timezone.utc,
                ),
            )
            events.append(
                {
                    "event_id": len(events) + 1,
                    "order_id": order_id,
                    "customer_id": customer_id,
                    "event_type": event_type,
                    "event_time": occurred_at.isoformat(),
                    "channel": channel,
                }
            )

    write_csv(
        DATA_DIR / "orders.csv",
        ["order_id", "customer_id", "order_date", "status", "channel"],
        orders,
    )
    write_csv(
        DATA_DIR / "order_items.csv",
        ["order_item_id", "order_id", "product_id", "quantity", "unit_price"],
        order_items,
    )
    write_csv(
        DATA_DIR / "customers.csv",
        ["customer_id", "customer_name", "email", "city", "signup_date"],
        customers,
    )
    write_csv(
        DATA_DIR / "products.csv",
        ["product_id", "product_name", "category", "unit_price", "active"],
        products,
    )
    with (DATA_DIR / "events.jsonl").open("w", encoding="utf-8") as output:
        for event in events:
            output.write(json.dumps(event, separators=(",", ":")) + "\n")

    print(f"Generated ShopKart data in {DATA_DIR}:")
    print(f"  orders.csv: {len(orders):,} rows")
    print(f"  order_items.csv: {len(order_items):,} rows")
    print(f"  customers.csv: {len(customers):,} rows")
    print(f"  products.csv: {len(products):,} rows")
    print(f"  events.jsonl: {len(events):,} rows")


if __name__ == "__main__":
    main()
