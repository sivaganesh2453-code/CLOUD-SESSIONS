"""Run basic customer analytics over the synthetic customer CSV with PySpark."""

import argparse
from pathlib import Path

from pyspark.sql import SparkSession
from pyspark.sql import functions as F
from pyspark.sql.types import (
    DateType,
    DecimalType,
    IntegerType,
    StringType,
    StructField,
    StructType,
)


DATASET = Path(__file__).resolve().parent / "customers_10000.csv"

CUSTOMER_SCHEMA = StructType(
    [
        StructField("customer_id", StringType(), nullable=False),
        StructField("first_name", StringType(), nullable=False),
        StructField("last_name", StringType(), nullable=False),
        StructField("email", StringType(), nullable=False),
        StructField("age", IntegerType(), nullable=False),
        StructField("city", StringType(), nullable=False),
        StructField("country", StringType(), nullable=False),
        StructField("signup_date", DateType(), nullable=False),
        StructField("acquisition_channel", StringType(), nullable=False),
        StructField("segment", StringType(), nullable=False),
        StructField("orders_count", IntegerType(), nullable=False),
        StructField("lifetime_value", DecimalType(10, 2), nullable=False),
        StructField("last_purchase_date", DateType(), nullable=False),
        StructField("satisfaction_score", DecimalType(3, 2), nullable=False),
    ]
)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Summarize the synthetic 10,000-customer dataset with PySpark."
    )
    parser.add_argument(
        "--csv",
        type=Path,
        default=DATASET,
        help="Path to customers_10000.csv (defaults to the copy beside this script).",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    csv_path = args.csv.expanduser().resolve()
    if not csv_path.is_file():
        raise FileNotFoundError(f"Customer dataset not found: {csv_path}")

    spark = (
        SparkSession.builder.appName("shopkart-day26")
        .master("local[*]")
        .config("spark.sql.shuffle.partitions", "8")
        .getOrCreate()
    )
    spark.sparkContext.setLogLevel("WARN")

    try:
        customers = (
            spark.read.option("header", True)
            .option("mode", "FAILFAST")
            .schema(CUSTOMER_SCHEMA)
            .csv(str(csv_path))
        )

        print(f"\nCustomer dataset: {csv_path}")
        print("Overall metrics")
        customers.agg(
            F.count("*").alias("customers"),
            F.sum("lifetime_value").alias("total_lifetime_value_usd"),
            F.avg("lifetime_value").alias("average_lifetime_value_usd"),
            F.avg("satisfaction_score").alias("average_satisfaction"),
            F.avg(F.when(F.col("orders_count") > 1, 1).otherwise(0)).alias(
                "repeat_customer_rate"
            ),
        ).show(truncate=False)

        print("Customers by segment")
        customers.groupBy("segment").agg(
            F.count("*").alias("customers"),
            F.avg("orders_count").alias("average_orders"),
            F.sum("lifetime_value").alias("total_lifetime_value_usd"),
        ).orderBy(F.desc("customers")).show(truncate=False)

        print("Customers by acquisition channel")
        customers.groupBy("acquisition_channel").agg(
            F.count("*").alias("customers"),
            F.sum("lifetime_value").alias("total_lifetime_value_usd"),
        ).orderBy(F.desc("customers")).show(truncate=False)

        print("Monthly sign-ups")
        customers.groupBy(F.date_format("signup_date", "yyyy-MM").alias("month")).agg(
            F.count("*").alias("new_customers")
        ).orderBy("month").show(24, truncate=False)
    finally:
        spark.stop()


if __name__ == "__main__":
    main()
