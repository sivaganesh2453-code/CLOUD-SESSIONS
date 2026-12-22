"""Load the synthetic orders CSV into a cached PySpark DataFrame."""

import argparse
import time
from pathlib import Path

from pyspark.sql import SparkSession
from pyspark.sql import functions as F
from pyspark.sql.types import (
    BooleanType,
    DateType,
    DecimalType,
    IntegerType,
    StringType,
    StructField,
    StructType,
)


ORDERS_CSV = Path(__file__).resolve().parent / "orders.csv"
ORDERS_SCHEMA = StructType(
    [
        StructField("id", StringType(), nullable=False),
        StructField("customer", StringType(), nullable=False),
        StructField("category", StringType(), nullable=False),
        StructField("channel", StringType(), nullable=False),
        StructField("status", StringType(), nullable=False),
        StructField("day", IntegerType(), nullable=False),
        StructField("total", DecimalType(10, 2), nullable=False),
        StructField("repeat", BooleanType(), nullable=False),
        StructField("customer_id", StringType(), nullable=False),
        StructField("customer_email", StringType(), nullable=False),
        StructField("product_name", StringType(), nullable=False),
        StructField("quantity", IntegerType(), nullable=False),
        StructField("unit_price", DecimalType(10, 2), nullable=False),
        StructField("payment_method", StringType(), nullable=False),
        StructField("order_date", DateType(), nullable=False),
        StructField("city", StringType(), nullable=False),
        StructField("country", StringType(), nullable=False),
    ]
)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Load and inspect the 10,000-row synthetic orders.csv with PySpark."
    )
    parser.add_argument(
        "--csv",
        type=Path,
        default=ORDERS_CSV,
        help="Path to orders.csv (defaults to the copy beside this script).",
    )
    parser.add_argument(
        "--no-keep-alive",
        action="store_true",
        help="Stop Spark after displaying the DataFrame instead of keeping its UI alive.",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    csv_path = args.csv.expanduser().resolve()
    if not csv_path.is_file():
        raise FileNotFoundError(
            f"Orders dataset not found: {csv_path}. "
            "Generate it with scripts\\generate_orders.ps1."
        )

    spark = (
        SparkSession.builder.appName("shopkart-day26")
        .master("local[*]")
        .config("spark.sql.shuffle.partitions", "8")
        .config("spark.driver.bindAddress", "127.0.0.1")
        .config("spark.driver.host", "127.0.0.1")
        .getOrCreate()
    )
    spark.sparkContext.setLogLevel("WARN")

    try:
        orders = (
            spark.read.option("header", True)
            .option("mode", "FAILFAST")
            .option("dateFormat", "yyyy-MM-dd")
            .schema(ORDERS_SCHEMA)
            .csv(str(csv_path))
            .cache()
        )
        orders.createOrReplaceTempView("orders")
        row_count = orders.count()
        if row_count != 10_000:
            raise ValueError(f"Expected 10,000 orders, loaded {row_count}.")

        print(
            f"Loaded {csv_path.name} into cached Spark DataFrame `orders`: "
            f"{row_count:,} rows, {len(ORDERS_SCHEMA)} columns."
        )
        print(f"Spark UI: {spark.sparkContext.uiWebUrl}")
        print("DataFrame schema:")
        orders.printSchema()
        print("Sample orders:")
        orders.show(10, truncate=False)
        spark.sparkContext.setJobGroup(
            "category-revenue", "Aggregate revenue by product category"
        )
        try:
            print("Revenue by product category:")
            orders.groupBy("category").agg(
                F.sum("total").alias("revenue_usd")
            ).orderBy(F.desc("revenue_usd")).show(truncate=False)
        finally:
            spark.sparkContext.setLocalProperty("spark.jobGroup.id", None)
            spark.sparkContext.setLocalProperty("spark.job.description", None)
            spark.sparkContext.setLocalProperty("spark.job.interruptOnCancel", None)
        print("Orders by status:")
        orders.groupBy("status").count().orderBy(F.desc("count")).show(truncate=False)
        print("Revenue from completed and shipped orders:")
        orders.where(F.col("status").isin("Completed", "Shipped")).agg(
            F.sum("total").alias("net_revenue_usd"),
            F.avg("total").alias("average_order_value_usd"),
        ).show(truncate=False)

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
