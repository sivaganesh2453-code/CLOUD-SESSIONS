$ErrorActionPreference = "Stop"

$count = 10000
$anchorDate = [datetime]::new(2026, 12, 22)
$random = [System.Random]::new(51873)
$root = Split-Path -Parent $PSScriptRoot
$customersPath = Join-Path $root "customers_10000.csv"
$outputPath = Join-Path $root "orders.csv"
$culture = [System.Globalization.CultureInfo]::InvariantCulture

if (-not (Test-Path -LiteralPath $customersPath -PathType Leaf)) {
  throw "Customer seed dataset not found: $customersPath"
}

$customers = @(Import-Csv -LiteralPath $customersPath)
if ($customers.Count -eq 0) {
  throw "Customer seed dataset is empty: $customersPath"
}

$products = @(
  [pscustomobject]@{ id = "SKU-1001"; name = "Wireless Headphones"; category = "Electronics"; base = 65; range = 230 }
  [pscustomobject]@{ id = "SKU-1002"; name = "Smart Home Hub"; category = "Electronics"; base = 89; range = 210 }
  [pscustomobject]@{ id = "SKU-2001"; name = "Everyday Jacket"; category = "Apparel"; base = 48; range = 140 }
  [pscustomobject]@{ id = "SKU-2002"; name = "Classic Sneakers"; category = "Apparel"; base = 54; range = 125 }
  [pscustomobject]@{ id = "SKU-3001"; name = "Ceramic Table Set"; category = "Home & Living"; base = 42; range = 160 }
  [pscustomobject]@{ id = "SKU-3002"; name = "Linen Bedding"; category = "Home & Living"; base = 59; range = 180 }
  [pscustomobject]@{ id = "SKU-4001"; name = "Daily Skincare Kit"; category = "Beauty"; base = 32; range = 105 }
  [pscustomobject]@{ id = "SKU-4002"; name = "Fragrance Set"; category = "Beauty"; base = 45; range = 145 }
  [pscustomobject]@{ id = "SKU-5001"; name = "Fitness Tracker"; category = "Sports"; base = 39; range = 190 }
  [pscustomobject]@{ id = "SKU-5002"; name = "Training Backpack"; category = "Sports"; base = 35; range = 115 }
)
$channels = @("Online store", "Marketplace", "Retail", "Social")
$paymentMethods = @("Credit card", "Debit card", "PayPal", "Bank transfer", "Digital wallet")
$headers = @(
  "id", "customer", "category", "channel", "status", "day", "total", "repeat",
  "customer_id", "customer_email", "product_name", "quantity", "unit_price",
  "payment_method", "order_date", "city", "country"
)

function ConvertTo-CsvField([object]$Value) {
  $text = [string]$Value
  return '"' + $text.Replace('"', '""') + '"'
}

$writer = [System.IO.StreamWriter]::new($outputPath, $false, [System.Text.UTF8Encoding]::new($false))
try {
  $writer.WriteLine(($headers -join ","))
  for ($index = 0; $index -lt $count; $index++) {
    $customer = $customers[$random.Next($customers.Count)]
    $product = $products[$random.Next($products.Count)]
    $quantity = $random.Next(1, 5)
    $unitPrice = $product.base + $random.NextDouble() * $product.range
    $day = $random.Next(30)
    $roll = $random.NextDouble()
    if ($roll -lt 0.66) { $status = "Completed" }
    elseif ($roll -lt 0.80) { $status = "Shipped" }
    elseif ($roll -lt 0.90) { $status = "Processing" }
    elseif ($roll -lt 0.96) { $status = "Cancelled" }
    else { $status = "Refunded" }

    $row = @(
      ("ORD-{0:D6}" -f (10001 + $index)),
      ("{0} {1}" -f $customer.first_name, $customer.last_name),
      $product.category,
      $channels[$random.Next($channels.Count)],
      $status,
      $day,
      ($unitPrice * $quantity).ToString("F2", $culture),
      ([bool]([int]$customer.orders_count -gt 1)).ToString().ToLowerInvariant(),
      $customer.customer_id,
      $customer.email,
      $product.name,
      $quantity,
      $unitPrice.ToString("F2", $culture),
      $paymentMethods[$random.Next($paymentMethods.Count)],
      $anchorDate.AddDays(-$day).ToString("yyyy-MM-dd", $culture),
      $customer.city,
      $customer.country
    )
    $writer.WriteLine((($row | ForEach-Object { ConvertTo-CsvField $_ }) -join ","))
  }
}
finally {
  $writer.Dispose()
}

Write-Output "Wrote $count synthetic orders to $outputPath"
