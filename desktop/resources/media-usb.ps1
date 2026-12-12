# Aurora - copy the iPhone camera roll to a folder over the USB cable (Windows).
# The phone must be unlocked and trusted. Files are copied as originals (HEIC/MOV).
# A run is only reported as finished when every phone file is in place with the same size.
param(
  [string]$Dest = '',
  [int]$TimeoutMin = 40,
  [switch]$List
)
$ErrorActionPreference = 'Stop'

$MEDIA_EXT = '^\.(jpe?g|heic|heif|png|mov|mp4|m4v|avi|gif|tiff?|dng)$'
$STALL_POLLS = 15   # 15 polls x 2 s = 30 s with no change and files still missing = stalled

function Out-Result($obj) { $obj | ConvertTo-Json -Compress -Depth 3 }

# Walk the phone folder tree and return every file with its path inside DCIM and its size.
function Get-PhoneFiles($folder, $prefix) {
  $out = New-Object System.Collections.ArrayList
  $stack = New-Object System.Collections.Stack
  $stack.Push(@($folder, $prefix))
  while ($stack.Count -gt 0) {
    $pair = $stack.Pop()
    $cur = $pair[0]
    $base = $pair[1]
    foreach ($it in @($cur.Items())) {
      $rel = if ($base) { $base + '\' + $it.Name } else { $it.Name }
      if ($it.IsFolder) {
        $sub = $null
        try { $sub = $it.GetFolder } catch { $sub = $null }
        if ($null -ne $sub) { $stack.Push(@($sub, $rel)) }
        continue
      }
      $size = -1
      try {
        $raw = $it.ExtendedProperty('System.Size')
        if ($null -ne $raw -and "$raw" -ne '') { $size = [int64]$raw }
      } catch { $size = -1 }
      [void]$out.Add([pscustomobject]@{ rel = $rel; size = $size })
    }
  }
  return $out
}

# Compare the copied tree with the phone list. Returns counts plus the first few bad paths.
function Test-Copy($target, $src) {
  $missing = 0
  $mismatch = 0
  $bad = New-Object System.Collections.ArrayList
  foreach ($e in $src) {
    $p = Join-Path $target $e.rel
    $item = $null
    if (Test-Path -LiteralPath $p -PathType Leaf) {
      $item = Get-Item -LiteralPath $p -ErrorAction SilentlyContinue
    }
    if ($null -eq $item) {
      $missing++
      if ($bad.Count -lt 5) { [void]$bad.Add($e.rel) }
      continue
    }
    if ($e.size -gt 0 -and $item.Length -ne $e.size) {
      $mismatch++
      if ($bad.Count -lt 5) { [void]$bad.Add($e.rel) }
    }
  }
  return @{ missing = $missing; mismatch = $mismatch; bad = @($bad) }
}

try {
  $shell = New-Object -ComObject Shell.Application
  $pc = $shell.NameSpace(17)
  $device = $null
  foreach ($item in @($pc.Items())) {
    if ($item.Name -match 'iPhone|iPad') { $device = $item; break }
  }
  if ($null -eq $device) {
    Out-Result @{ ok = $false; error = 'No iPhone found over USB. Connect the cable, unlock the phone and tap Trust, then try again.' }
    exit 0
  }
  if ($List) {
    Out-Result @{ ok = $true; device = $device.Name; dest = ''; count = 0; bytes = 0 }
    exit 0
  }
  if ([string]::IsNullOrWhiteSpace($Dest)) {
    Out-Result @{ ok = $false; error = 'No destination folder was given.' }
    exit 0
  }

  $deviceFolder = $null
  try { $deviceFolder = $device.GetFolder } catch { $deviceFolder = $null }
  if ($null -eq $deviceFolder) {
    Out-Result @{ ok = $false; error = 'The phone did not answer over USB. Unlock the phone, tap Trust, then try again.' }
    exit 0
  }

  $storage = $null
  foreach ($s in @($deviceFolder.Items())) {
    if ($s.Name -match 'Internal Storage' -and $s.IsFolder) { $storage = $s; break }
  }
  if ($null -eq $storage) {
    foreach ($s in @($deviceFolder.Items())) { if ($s.IsFolder) { $storage = $s; break } }
  }

  $dcim = $null
  if ($null -ne $storage) {
    $storageFolder = $null
    try { $storageFolder = $storage.GetFolder } catch { $storageFolder = $null }
    if ($null -ne $storageFolder) {
      foreach ($f in @($storageFolder.Items())) {
        if ($f.Name -eq 'DCIM') { $dcim = $f; break }
      }
    }
  }
  if ($null -eq $dcim) {
    Out-Result @{ ok = $false; error = 'The DCIM folder was not found. Unlock the phone, tap Trust, and use a data cable, not a charge-only cable.' }
    exit 0
  }

  # Read the phone list first, so the copy can be checked file by file afterwards.
  $dcimFolder = $null
  try { $dcimFolder = $dcim.GetFolder } catch { $dcimFolder = $null }
  if ($null -eq $dcimFolder) {
    Out-Result @{ ok = $false; error = 'The phone did not open its DCIM folder. Unlock the phone, tap Trust, then try again.' }
    exit 0
  }
  $src = @(Get-PhoneFiles $dcimFolder 'DCIM')
  if ($src.Count -eq 0) {
    Out-Result @{ ok = $false; error = 'The phone camera roll looks empty, or the phone locked again. Unlock the phone, tap Trust, then run it again.' }
    exit 0
  }
  $expectedCount = $src.Count
  $expectedBytes = 0
  $mediaCount = 0
  foreach ($e in $src) {
    if ($e.size -gt 0) { $expectedBytes += $e.size }
    if ($e.rel -match $MEDIA_EXT) { $mediaCount++ }
  }

  if (-not (Test-Path -LiteralPath $Dest)) { New-Item -ItemType Directory -Path $Dest -Force | Out-Null }
  # New folder per run, so an older half copy can never pass as this copy.
  $stamp = Get-Date -Format 'yyyy-MM-dd_HH-mm-ss'
  $target = Join-Path $Dest ('iPhone-' + $stamp)
  New-Item -ItemType Directory -Path $target -Force | Out-Null
  $targetNs = $shell.NameSpace($target)
  # 16 = yes to all, 4 = no progress dialog, 512 = no confirm for new folders
  $targetNs.CopyHere($dcim, (16 -bor 4 -bor 512))

  $deadline = (Get-Date).AddMinutes($TimeoutMin)
  $lastKey = ''
  $stall = 0
  $verified = $false
  $copied = 0
  $copiedBytes = [int64]0
  while ((Get-Date) -lt $deadline) {
    Start-Sleep -Seconds 2
    $files = @(Get-ChildItem -LiteralPath $target -Recurse -File -ErrorAction SilentlyContinue)
    $copied = $files.Count
    $copiedBytes = [int64]0
    foreach ($f in $files) { $copiedBytes += $f.Length }
    $key = "$copied|$copiedBytes"
    if ($copied -ge $expectedCount -and $copiedBytes -ge $expectedBytes) {
      $check = Test-Copy $target $src
      if ($check.missing -eq 0 -and $check.mismatch -eq 0) { $verified = $true; break }
    }
    if ($key -eq $lastKey) { $stall++ } else { $stall = 0 }
    $lastKey = $key
    if ($stall -ge $STALL_POLLS) { break }
  }

  $check = Test-Copy $target $src
  $note = ''
  if ($verified -eq $true -and $check.missing -eq 0 -and $check.mismatch -eq 0) {
    if ($mediaCount -eq 0) { $note = 'The files are on this PC, but none has a photo or video name.' }
    Out-Result @{
      ok = $true; verified = $true; device = $device.Name; dest = $target;
      count = $mediaCount; files = $expectedCount; bytes = [int64]$copiedBytes; note = $note
    }
    exit 0
  }

  $why = if ($copied -eq 0) {
    'No file arrived. Windows may show an error box on the taskbar: check it, unlock the phone and tap Trust, then run it again.'
  } elseif ($check.missing -gt 0) {
    "$($check.missing) file(s) from the phone are not on this PC."
  } else {
    "$($check.mismatch) file(s) have a different size, so they may be cut short."
  }
  $sample = ''
  if (@($check.bad).Count -gt 0) { $sample = ' First: ' + (@($check.bad) -join ', ') + '.' }
  Out-Result @{
    ok = $false; verified = $false; device = $device.Name; dest = $target;
    count = $mediaCount; files = $expectedCount; copied = $copied; bytes = [int64]$copiedBytes;
    missing = $check.missing; mismatch = $check.mismatch;
    error = "The copy is NOT finished: $copied of $expectedCount files are in place and $($check.missing + $check.mismatch) did not copy correctly. $why$sample Keep the cable in, check the free space on this PC, then run it again. Unfinished files are in $target"
  }
  exit 0
} catch {
  Out-Result @{ ok = $false; verified = $false; error = $_.Exception.Message }
  exit 0
}
