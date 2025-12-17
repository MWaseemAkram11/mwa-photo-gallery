# Clean
Write-Host "Cleaning..." -ForegroundColor Yellow
Remove-Item -Recurse -Force dist -ErrorAction SilentlyContinue
Remove-Item -Recurse -Force .angular -ErrorAction SilentlyContinue

# Build browser only first
Write-Host "Building browser app..." -ForegroundColor Green
ng build --configuration production

Write-Host "Build complete!" -ForegroundColor Green