# Start backend
Write-Host "Starting backend..."
$backendLog = "backend.log"
Start-Job -Name "Backend" -ScriptBlock {
    cd "d:/Tool/WEB/LOVABLE/GD/backend"
    npx tsx watch src/server.ts 2>&1 | Tee-Object -FilePath $using:backendLog
}

# Wait a bit for backend to start
Start-Sleep -Seconds 5

# Check backend log
Write-Host "Backend log (last 10 lines):"
if (Test-Path $backendLog) {
    Get-Content $backendLog -Tail 10
} else {
    Write-Host "Backend log not found."
}

# Start frontend
Write-Host "Starting frontend..."
$frontendLog = "frontend.log"
Start-Job -Name "Frontend" -ScriptBlock {
    cd "d:/Tool/WEB/LOVABLE/GD"
    npm run dev 2>&1 | Tee-Object -FilePath $using:frontendLog
}

Start-Sleep -Seconds 5

# Check frontend log
Write-Host "Frontend log (last 10 lines):"
if (Test-Path $frontendLog) {
    Get-Content $frontendLog -Tail 10
} else {
    Write-Host "Frontend log not found."
}

Write-Host "Services started. Check logs: $backendLog, $frontendLog"
Write-Host "Backend URL: http://localhost:5000"
Write-Host "Frontend URL: http://localhost:3000"