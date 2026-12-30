$env:JAVA_HOME = "C:\Program Files\Java\jdk-25"
$env:PATH = "C:\Program Files\Java\jdk-25\bin;" + $env:PATH

Write-Host "Starting ResolveDesk Backend on http://localhost:8080/api ..."
java -jar target\backend-1.0.0.jar --spring.profiles.active=local
