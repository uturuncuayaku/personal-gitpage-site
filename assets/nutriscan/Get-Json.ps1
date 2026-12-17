param(
        [Parameter(Mandatory = $true)]
        [string]$UPC
     )

# Define URL and output filename
$url = "https://world.openfoodfacts.org/api/v0/product/$UPC.json"
$outputFile = "$PWD\OFF_$UPC.json"

# Make the request and save the raw JSON
Invoke-RestMethod -Uri $url -Method Get |
    ConvertTo-Json -Depth 10 |
    Out-File -FilePath $outputFile -Encoding UTF8

Write-Output "Saved product JSON for UPC $UPC to $outputFile"

