# 测试 Dify API Key 是否有效
# 请替换 YOUR_API_KEY 为你的实际 API Key

$API_KEY = "app-KrThRTIMLuU15qyUdAII8Ghe"  # 替换为你的 API Key

$headers = @{
    "Authorization" = "Bearer $API_KEY"
    "Content-Type" = "application/json"
}

$body = @{
    inputs = @{}
    query = "测试消息"
    response_mode = "blocking"
    user = "test-user"
} | ConvertTo-Json

try {
    Write-Host "正在测试 Dify API Key..." -ForegroundColor Yellow
    $response = Invoke-RestMethod -Uri "https://api.dify.ai/v1/chat-messages" -Method POST -Headers $headers -Body $body
    Write-Host "✅ API Key 有效！" -ForegroundColor Green
    Write-Host "响应: $($response | ConvertTo-Json -Depth 3)" -ForegroundColor Cyan
} catch {
    Write-Host "❌ API Key 无效或请求失败" -ForegroundColor Red
    Write-Host "错误信息: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "状态码: $($_.Exception.Response.StatusCode.value__)" -ForegroundColor Red
}
