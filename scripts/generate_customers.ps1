$ErrorActionPreference = "Stop"

$count = 10000
$anchorDate = [datetime]::new(2026, 12, 15)
$random = [System.Random]::new(24121)
$outputPath = Join-Path (Split-Path -Parent $PSScriptRoot) "customers_10000.csv"
$culture = [System.Globalization.CultureInfo]::InvariantCulture

$firstNames = @(
  "Avery", "Blake", "Cameron", "Dakota", "Ellis", "Finley", "Harper", "Jordan",
  "Kai", "Logan", "Morgan", "Parker", "Quinn", "Riley", "Sage", "Taylor",
  "Amara", "Arjun", "Chloe", "Ethan", "Isla", "Luca", "Maya", "Noah",
  "Olivia", "Priya", "Sofia", "Theo", "Zara", "Ibrahim"
)
$lastNames = @(
  "Anderson", "Bennett", "Carter", "Diaz", "Edwards", "Foster", "Garcia",
  "Hughes", "Ivanov", "Johnson", "Kim", "Lopez", "Martin", "Nguyen", "Patel",
  "Reed", "Singh", "Turner", "Walker", "Young", "Brown", "Chen", "Davis",
  "Evans", "Hall", "Khan", "Miller", "Robinson", "Scott", "Wilson"
)
$locations = [ordered]@{
  "United States" = @("Austin", "Boston", "Chicago", "Denver", "Seattle", "Miami")
  "Canada" = @("Calgary", "Montreal", "Ottawa", "Toronto", "Vancouver")
  "United Kingdom" = @("Bristol", "Edinburgh", "London", "Manchester")
  "Australia" = @("Adelaide", "Brisbane", "Melbourne", "Perth", "Sydney")
  "India" = @("Bengaluru", "Chennai", "Delhi", "Hyderabad", "Mumbai", "Pune")
}
$countries = @($locations.Keys)
$channels = @("Organic Search", "Paid Search", "Social", "Referral", "Email", "Direct")
$channelWeights = @(24, 18, 17, 14, 12, 15)
$headers = @(
  "customer_id", "first_name", "last_name", "email", "age", "city", "country",
  "signup_date", "acquisition_channel", "segment", "orders_count",
  "lifetime_value", "last_purchase_date", "satisfaction_score"
)

$writer = [System.IO.StreamWriter]::new($outputPath, $false, [System.Text.UTF8Encoding]::new($false))
try {
  $writer.WriteLine(($headers -join ","))
  for ($index = 0; $index -lt $count; $index++) {
    $firstName = $firstNames[$random.Next($firstNames.Count)]
    $lastName = $lastNames[$random.Next($lastNames.Count)]
    $country = $countries[$random.Next($countries.Count)]
    $signupDate = $anchorDate.AddDays(-$random.Next(730))
    $ordersCount = [math]::Min(35, 1 + [int](-[math]::Log(1 - $random.NextDouble()) * 4.2))
    if ($ordersCount -ge 10) { $segment = "VIP" }
    elseif ($ordersCount -ge 2) { $segment = "Returning" }
    else { $segment = "New" }

    $daysSinceSignup = ($anchorDate - $signupDate).Days
    $lastPurchaseDate = $signupDate.AddDays($random.Next($daysSinceSignup + 1))
    $averageOrderValue = 38 + $random.NextDouble() * 252
    $lifetimeValue = $averageOrderValue * $ordersCount * (0.82 + $random.NextDouble() * 0.36)
    $channelRoll = $random.Next(100)
    $channelIndex = 0
    $weightTotal = 0
    while ($channelIndex -lt $channelWeights.Count - 1 -and $channelRoll -ge ($weightTotal + $channelWeights[$channelIndex])) {
      $weightTotal += $channelWeights[$channelIndex]
      $channelIndex++
    }

    $row = @(
      ("CUST-{0:D6}" -f ($index + 1)),
      $firstName,
      $lastName,
      ("{0}.{1}.{2:D6}@example.com" -f $firstName.ToLowerInvariant(), $lastName.ToLowerInvariant(), ($index + 1)),
      $random.Next(18, 76),
      $locations[$country][$random.Next($locations[$country].Count)],
      $country,
      $signupDate.ToString("yyyy-MM-dd", $culture),
      $channels[$channelIndex],
      $segment,
      $ordersCount,
      $lifetimeValue.ToString("F2", $culture),
      $lastPurchaseDate.ToString("yyyy-MM-dd", $culture),
      (2.5 + $random.NextDouble() * 2.5).ToString("F2", $culture)
    )
    $writer.WriteLine(($row -join ","))
  }
}
finally {
  $writer.Dispose()
}

Write-Output "Wrote $count synthetic customer records to $outputPath"
