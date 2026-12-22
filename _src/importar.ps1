param([Parameter(Mandatory=$true)][string]$Archivo)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$book = [IO.Compression.ZipFile]::OpenRead((Resolve-Path -LiteralPath $Archivo).Path)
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
        if (!$headers -or $cells.J -ne 'OK' -or $cells.H -notmatch '^\d+(\.\d+)?$' -or [double]$cells.H -le 0) { continue }
        # Lista cerrada de componentes. No exportar otras hojas ni columnas.
        $name = $cells.B.Trim().ToUpperInvariant()
        if ($name -match '^SSD/NVME ' -and $name -notmatch ' NUEVO$') { continue }
        if ($name -match '^(H\d|B\d|A\d|I[35]-|RYZEN |DDR[45] |SSD/NVME |GTX |RTX |RX |CASE |[0-9]+W |MONITOR |COOLER |L.QUIDA )') {
            $prices[$name] = [math]::Round([double]$cells.H,2)
        }
    }
    if ($prices.Count -lt 90) { throw 'Lista incompleta. Recalcula y guarda el Excel antes de importar.' }
    [Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
    $prices | ConvertTo-Json
} finally { $book.Dispose() }
