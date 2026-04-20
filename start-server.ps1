# Al Jannat POS - Server Diagnostic & Startup Script
# Run from VS Code terminal: powershell -ExecutionPolicy Bypass -File "start-server.ps1"

Write-Host "==============================================" -ForegroundColor Cyan
Write-Host "Al Jannat POS - Server Diagnostic & Startup" -ForegroundColor Cyan
Write-Host "==============================================" -ForegroundColor Cyan
Write-Host ""

# Step 1: Check if port 5000 is already in use
Write-Host "[1/3] Checking if port 5000 is already listening..." -ForegroundColor Yellow
$port = 5000
$portInUse = $false

try {
    $connections = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
    if ($connections) {
        $portInUse = $true
        $processId = $connections[0].OwningProcess
        $process = Get-Process -Id $processId -ErrorAction SilentlyContinue
        Write-Host "✓ Port $port is already in use!" -ForegroundColor Green
        Write-Host "  Process: $($process.Name) (PID: $processId)" -ForegroundColor Green
        Write-Host "  Your server is already running." -ForegroundColor Green
    }
}
catch {
    Write-Host "✓ Port $port is available (not in use)" -ForegroundColor Green
}

Write-Host ""

# Step 2: If port is not in use, start the server
if (-not $portInUse) {
    Write-Host "[2/3] Starting Node.js server..." -ForegroundColor Yellow
    
    $serverPath = Join-Path -Path $PSScriptRoot -ChildPath "server"
    $serverFile = Join-Path -Path $serverPath -ChildPath "server.js"
    
    if (-not (Test-Path $serverFile)) {
        Write-Host "✗ ERROR: server.js not found at $serverFile" -ForegroundColor Red
        Write-Host "Current script location: $PSScriptRoot" -ForegroundColor Red
        exit 1
    }
    
    Write-Host "  Server path: $serverPath" -ForegroundColor Cyan
    Write-Host "  Starting server..." -ForegroundColor Cyan
    
    # Start the server in a new window (or in background)
    # Using Start-Process to keep it running even if this script closes
    try {
        Push-Location $serverPath
        
        # Check if npm start is available or use node directly
        $packageJson = Join-Path -Path $serverPath -ChildPath "package.json"
        if (Test-Path $packageJson) {
            Write-Host "  Found package.json - using 'npm start'" -ForegroundColor Cyan
            Start-Process -NoNewWindow -FilePath "npm" -ArgumentList "start" -PassThru | Out-Null
        }
        else {
            Write-Host "  Using 'node server.js' to start server" -ForegroundColor Cyan
            Start-Process -NoNewWindow -FilePath "node" -ArgumentList "server.js" -PassThru | Out-Null
        }
        
        Pop-Location
        
        Write-Host "✓ Server startup command executed" -ForegroundColor Green
        Write-Host "  Waiting for server to initialize (5 seconds)..." -ForegroundColor Cyan
        Start-Sleep -Seconds 5
    }
    catch {
        Write-Host "✗ ERROR: Failed to start server: $_" -ForegroundColor Red
        Pop-Location
        exit 1
    }
}

# Step 3: Verify server is listening on port 5000
Write-Host ""
Write-Host "[3/3] Verifying server is listening on port $port..." -ForegroundColor Yellow

$maxAttempts = 10
$attempt = 0
$serverRunning = $false

while ($attempt -lt $maxAttempts) {
    try {
        $connections = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
        if ($connections) {
            $serverRunning = $true
            break
        }
    }
    catch {
        # Ignore error, try again
    }
    
    $attempt++
    if ($attempt -lt $maxAttempts) {
        Start-Sleep -Seconds 1
    }
}

Write-Host ""
if ($serverRunning) {
    Write-Host "=============================================" -ForegroundColor Green
    Write-Host "✓ SUCCESS: Server is running on port $port" -ForegroundColor Green
    Write-Host "=============================================" -ForegroundColor Green
    Write-Host ""
    Write-Host "Your backend is ready!" -ForegroundColor Green
    Write-Host "Test URL: http://localhost:5000/" -ForegroundColor Cyan
    Write-Host "Inventory endpoint: http://localhost:5000/api/inventory/all" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "Frontend can now connect to: http://localhost:5000/api/*" -ForegroundColor Green
}
else {
    Write-Host "=============================================" -ForegroundColor Red
    Write-Host "✗ ERROR: Server is NOT listening on port $port" -ForegroundColor Red
    Write-Host "=============================================" -ForegroundColor Red
    Write-Host ""
    Write-Host "Troubleshooting steps:" -ForegroundColor Yellow
    Write-Host "1. Check the Node.js server logs in the terminal" -ForegroundColor Yellow
    Write-Host "2. Verify Node.js is installed: run 'node --version'" -ForegroundColor Yellow
    Write-Host "3. Check if server.js has errors: run 'node server.js' manually" -ForegroundColor Yellow
    Write-Host "4. Verify the database connection in server/config/db.js" -ForegroundColor Yellow
    exit 1
}
