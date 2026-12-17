param (
        [string]$JsonPath = "$PSScriptRoot\OFF_0123456789104.json"
      )

function Find-Key {
    param (
            [object]$Node,
            [string]$KeyToFind = "nutriments",
            [string]$CurrentPath = "",
            [int]$Depth = 0
          )
   if ($null -eq $Node){
       Write-Host "Null encountered at path: $CurrentPath (Depth: $Depth)"
           return
   }

#Write-Host "Current path: ${CurrentPath}"
#Write-Host "Checking key: $key at path: $CurrentPath : (Depth: $Depth)"

    # Handle PSCustomObject (JSON object)
    if ($Node -is [pscustomobject]) {
        foreach ($property in $Node.PSObject.Properties) {
            $key = $property.Name
            $value = $property.Value
            $newPath = if ($CurrentPath) { "$CurrentPath.$key" } else { $key }

            if ($key -eq $KeyToFind) {
                Write-Output "${CurrentPath}"
                Write-Output "✅ Found '$KeyToFind' at path: $newPath (Depth: $Depth)"
                Write-Output "   Value: $value"
            }

            Find-Key -Node $value -KeyToFind $KeyToFind -CurrentPath $newPath -Depth ($Depth + 1)
        }
    }
    # Handle arrays
    elseif ($Node -is [System.Collections.IEnumerable] -and -not ($Node -is [string])) {
        $i = 0
        foreach ($item in $Node) {
            Find-Key -Node $item -KeyToFind $KeyToFind -CurrentPath "$CurrentPath[$i]" -Depth ($Depth + 1)
            $i++
        }
    }
    # Leaf node (string, int, null, etc.)
    else {
#Write-Host "Leaf node at path: $CurrentPath (Depth: $Depth) - Value: $Node"
    } 
}

# Ensure file exists
if (-Not (Test-Path -Path $Jsonpath)){
        Write-Error "File not found: $JsonPath"
        exit 1
}

# Load and parse JSON
$jsonText = Get-Content -Path $JsonPath -Raw
$jsonObj = $jsonText | ConvertFrom-Json

# Begin search
Find-Key -Node $jsonObj



