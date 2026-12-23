"""Load the multi-file ShopKart training data into PySpark DataFrames."""

import argparse
import sys
import time
from pathlib import Path

from pyspark.sql import SparkSession
from pyspark.sql.types import DateType, IntegerType, StringType, StructField, StructType


DATA_DIR = Path(__file__).resolve().parent / "shopkart_data"
ORDERS_SCHEMA = StructType(
    [
        StructField("order_id", IntegerType()),
        StructField("customer_id", IntegerType()),
        StructField("order_date", DateType()),
        StructField("status", StringType()),
        StructField("channel", StringType()),
    ]
)
REQUIRED_FILES = (
    "orders.csv",
    "order_items.csv",
    "customers.csv",
    "products.csv",
    "events.jsonl",
)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Load and inspect the multi-file synthetic ShopKart dataset."
    )
    parser.add_argument(
        "--data-dir",
        type=Path,
        default=DATA_DIR,
        help="Directory containing the ShopKart CSV and JSONL files.",
    )
    parser.add_argument(
        "--no-keep-alive",
        action="store_true",
        help="Stop Spark after displaying the DataFrames instead of keeping its UI alive.",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    data_dir = args.data_dir.expanduser().resolve()
    missing_files = [name for name in REQUIRED_FILES if not (data_dir / name).is_file()]
    if missing_files:
        raise FileNotFoundError(
            f"Missing ShopKart data files in {data_dir}: {', '.join(missing_files)}. "
            "Generate them with python generate_shopkart_data.py."
        )

    spark = (
        SparkSession.builder.appName("shopkart-multi-file")
        .master("local[*]")
        .config("spark.sql.shuffle.partitions", "8")
        .config("spark.driver.bindAddress", "127.0.0.1")
        .config("spark.driver.host", "127.0.0.1")
        .config("spark.pyspark.python", sys.executable)
        .config("spark.pyspark.driver.python", sys.executable)
        .getOrCreate()
    )
    spark.sparkContext.setLogLevel("WARN")

    try:
        orders = spark.read.csv(
            str(data_dir / "orders.csv"),
            header=True,
            schema=ORDERS_SCHEMA,
            dateFormat="yyyy-MM-dd",
            mode="FAILFAST",
        )
        items = spark.read.csv(
            str(data_dir / "order_items.csv"), header=True, inferSchema=True
        )
        cust = spark.read.csv(
            str(data_dir / "customers.csv"), header=True, inferSchema=True
        )
        prods = spark.read.csv(
            str(data_dir / "products.csv"), header=True, inferSchema=True
        )
        events = spark.read.json(str(data_dir / "events.jsonl"))
        small = spark.createDataFrame([(1, "web"), (2, "app")], ["id", "channel"])

        print(f"Loaded ShopKart files from {data_dir}")
        print(f"Spark UI: {spark.sparkContext.uiWebUrl}")
        print("Orders schema:")
        orders.printSchema()
        print("First 3 orders:")
        orders.show(3, truncate=False)
        counts = {
            "orders": orders.count(),
            "items": items.count(),
            "customers": cust.count(),
            "products": prods.count(),
            "events": events.count(),
        }
        print(
            "Row counts: "
            + ", ".join(f"{name}={count:,}" for name, count in counts.items())
        )
        print("Small example DataFrame:")
        small.show(truncate=False)

        if not args.no_keep_alive:
            print("Spark is running. Press Ctrl+C to stop the session.")
            while True:
                time.sleep(1)
    except KeyboardInterrupt:
        print("\nStopping the Spark session.")
    finally:
        spark.stop()


if __name__ == "__main__":
    main()
