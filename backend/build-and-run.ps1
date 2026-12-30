$env:JAVA_HOME = "C:\Program Files\Java\jdk-25"
$env:PATH = "C:\Program Files\Java\jdk-25\bin;" + $env:PATH
$mvn = (Get-ChildItem "$env:USERPROFILE\.m2\wrapper\dists\apache-maven-3.9.16" -Filter "mvn.cmd" -Recurse | Select-Object -First 1).FullName

Write-Host "=== Building ResolveDesk Backend ==="
& $mvn clean package -DskipTests
if ($LASTEXITCODE -eq 0) {
    Write-Host "=== BUILD SUCCESS - Starting server ==="
    java -jar target\backend-1.0.0.jar --spring.profiles.active=local
} else {
    Write-Host "=== BUILD FAILED ==="
    exit 1
}
