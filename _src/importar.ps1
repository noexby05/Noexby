param([Parameter(Mandatory=$true)][string]$Archivo,[switch]$Revisar)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
Add-Type -AssemblyName System.IO.Compression
# Leer la ultima version guardada sin bloquear el archivo abierto en Excel.
$path = (Resolve-Path -LiteralPath $Archivo).Path
$stamp = [IO.File]::GetLastWriteTimeUtc($path)
$snapshot = [IO.MemoryStream]::new()
try {
    $file = [IO.File]::Open($path,'Open','Read',([IO.FileShare]::ReadWrite -bor [IO.FileShare]::Delete))
    try { $file.CopyTo($snapshot) } finally { $file.Dispose() }
    if ($stamp -ne [IO.File]::GetLastWriteTimeUtc($path)) { throw 'Vuelve a importar cuando termine de guardarse el Excel.' }
    $snapshot.Position=0
    $book = [IO.Compression.ZipArchive]::new($snapshot,[IO.Compression.ZipArchiveMode]::Read)
} catch { $snapshot.Dispose(); throw }
function ReadXml($key) {
    $reader = [IO.StreamReader]::new($book.GetEntry($key).Open())
    try { [xml]$reader.ReadToEnd() } finally { $reader.Dispose() }
}
function ValueOf($cell) {
    if ($cell.t -eq 's') { return $strings[[int]$cell.v].InnerText }
    if ($cell.t -eq 'inlineStr') { return $cell.is.InnerText }
    return $cell.v
}
try {
    $sheets = (ReadXml 'xl/workbook.xml').workbook.sheets.sheet
    if ($sheets[2].name -ne 'COMPONENTES') { throw 'Se esperaba COMPONENTES como tercera hoja.' }
    if ($book.GetEntry('xl/sharedStrings.xml')) { $strings = (ReadXml 'xl/sharedStrings.xml').sst.si }
    $rows = (ReadXml 'xl/worksheets/sheet3.xml').worksheet.sheetData.row
    $prices = [ordered]@{}
    $review = @()
    $headers = $false
    foreach ($row in $rows) {
        $cells = @{}
        foreach ($cell in $row.c) {
            $col = $cell.r -replace '\d',''
            if ($col -in 'B','H','J') { $cells[$col] = ValueOf $cell }
        }
        if ($cells.B -eq 'Componente / modelo' -and $cells.H -eq 'Venta aplicada' -and $cells.J -eq 'Estado') {
            $headers = $true
            continue
        }
        if (!$headers -or !$cells.B -or $cells.J -notin 'OK','FUERA DE RANGO','BAJO COSTO' -or $cells.H -notmatch '^\d+(\.\d+)?$') { continue }
        # Lista cerrada de componentes. No exportar otras hojas ni columnas.
        $name = $cells.B.Trim().ToUpperInvariant()
        if ($name -match '^SSD/NVME ' -and $name -notmatch ' NUEVO$') { continue }
        if ([double]$cells.H -eq 0 -and $name -notmatch '^DISIPADOR STOCK/B.SICO$') { continue }
        if ($name -match '^(H\d|B\d|A\d|I[35]-|RYZEN |DDR[45] |SSD/NVME |GTX |RTX |RX |CASE |[0-9]+W |MONITOR |COOLER |L.QUIDA |DISIPADOR STOCK/B.SICO$)') {
            $prices[$name] = [math]::Round([double]$cells.H,2)
            if ($cells.J -ne 'OK') { $review += $name }
        }
    }
    if ($prices.Count -lt 90) { throw 'Lista incompleta. Recalcula y guarda el Excel antes de importar.' }
    [Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
    if ($Revisar) { ConvertTo-Json -InputObject $review } else { $prices | ConvertTo-Json }
} finally { $book.Dispose() }
