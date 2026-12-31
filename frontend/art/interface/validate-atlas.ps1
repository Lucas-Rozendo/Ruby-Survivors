$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
$assets=Join-Path $PSScriptRoot '../../src/assets'
foreach($spec in @(@('ruby-upgrades-196.png',4,4,48),@('ruby-crystals-196.png',4,1,16))){
  $name,$cols,$rows,$cell=$spec
  $bitmap=[Drawing.Bitmap]::FromFile((Join-Path $assets $name))
  try {
    if($bitmap.Width -ne $cols*$cell -or $bitmap.Height -ne $rows*$cell){throw "Invalid dimensions: $name"}
    for($tile=0;$tile -lt $cols*$rows;$tile++){
      $count=0
      for($y=0;$y -lt $cell;$y++){
        for($x=0;$x -lt $cell;$x++){
          $a=$bitmap.GetPixel(($tile%$cols)*$cell+$x,[int][Math]::Floor($tile/$cols)*$cell+$y).A
          if($a -ne 0 -and $a -ne 255){throw "Partial alpha: $name tile $tile"}
          if($a -eq 255){
            if($x -eq 0 -or $y -eq 0 -or $x -eq $cell-1 -or $y -eq $cell-1){throw "Missing safe margin: $name tile $tile"}
            $count++
          }
        }
      }
      if($count -lt $cell){throw "Empty tile: $name tile $tile"}
    }
    Write-Output "$name : $($cols*$rows) tiles validated, binary alpha, transparent margins"
  } finally { $bitmap.Dispose() }
}
