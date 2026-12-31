param(
  [Parameter(Mandatory=$true)][string]$Source,
  [Parameter(Mandatory=$true)][string]$Destination,
  [Parameter(Mandatory=$true)][int]$Columns,
  [Parameter(Mandatory=$true)][int]$Rows,
  [Parameter(Mandatory=$true)][int]$Cell,
  [int]$OutputColumns=$Columns
)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
$inputPath=(Resolve-Path -LiteralPath $Source).Path
$outputPath=[IO.Path]::GetFullPath((Join-Path (Get-Location) $Destination))
$src=[Drawing.Bitmap]::FromFile($inputPath)
$outRows=[int][Math]::Ceiling($Columns*$Rows/$OutputColumns)
$out=[Drawing.Bitmap]::new($OutputColumns*$Cell,$outRows*$Cell,[Drawing.Imaging.PixelFormat]::Format32bppArgb)
try {
  for($i=0;$i -lt $Columns*$Rows;$i++){
    $col=$i%$Columns; $row=[int][Math]::Floor($i/$Columns)
    $x0=[int][Math]::Floor($col*$src.Width/$Columns);$x1=[int][Math]::Floor(($col+1)*$src.Width/$Columns)
    $y0=[int][Math]::Floor($row*$src.Height/$Rows);$y1=[int][Math]::Floor(($row+1)*$src.Height/$Rows)
    $minX=$x1;$minY=$y1;$maxX=-1;$maxY=-1
    # Alpha scan on a 2px stride, with 1px safe margin. No drawing or color generation.
    for($y=$y0;$y -lt $y1;$y+=2){
      for($x=$x0;$x -lt $x1;$x+=2){
        if($src.GetPixel($x,$y).A -ge 160){
          $minX=[Math]::Min($minX,$x);$maxX=[Math]::Max($maxX,$x)
          $minY=[Math]::Min($minY,$y);$maxY=[Math]::Max($maxY,$y)
        }
      }
    }
    if($maxX -lt $minX -or $maxY -lt $minY){throw "Empty sprite $i"}
    $minX=[Math]::Max($x0,$minX-1);$maxX=[Math]::Min($x1-1,$maxX+1)
    $minY=[Math]::Max($y0,$minY-1);$maxY=[Math]::Min($y1-1,$maxY+1)
    $w=$maxX-$minX+1;$h=$maxY-$minY+1
    $margin=if($Cell -ge 32){3}else{1}
    $scale=($Cell-2*$margin)/[Math]::Max($w,$h)
    $nw=[int][Math]::Max(1,[Math]::Round($w*$scale));$nh=[int][Math]::Max(1,[Math]::Round($h*$scale))
    $ox=($i%$OutputColumns)*$Cell+[int][Math]::Floor(($Cell-$nw)/2)
    $oy=[int][Math]::Floor($i/$OutputColumns)*$Cell+[int][Math]::Floor(($Cell-$nh)/2)
    $opaque=0
    for($y=0;$y -lt $nh;$y++){
      for($x=0;$x -lt $nw;$x++){
        $sx=$minX+[int][Math]::Min($w-1,[Math]::Floor(($x+.5)*$w/$nw))
        $sy=$minY+[int][Math]::Min($h-1,[Math]::Floor(($y+.5)*$h/$nh))
        $p=$src.GetPixel($sx,$sy)
        if($p.A -ge 160){$out.SetPixel($ox+$x,$oy+$y,[Drawing.Color]::FromArgb(255,$p.R,$p.G,$p.B));$opaque++}
      }
    }
    if($opaque -lt $Cell){throw "Insufficient sprite pixels $i ($opaque)"}
    Write-Output "Tile $i : ${nw}x${nh}, $opaque opaque pixels"
  }
  $out.Save($outputPath,[Drawing.Imaging.ImageFormat]::Png)
} finally {$src.Dispose();$out.Dispose()}
