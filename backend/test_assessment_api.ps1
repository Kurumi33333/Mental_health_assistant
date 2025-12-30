# 心理评估量表 API 测试脚本
# 使用方法：.\test_assessment_api.ps1

$baseUrl = "http://localhost:8000/api/v1"

Write-Host "===============================================" -ForegroundColor Cyan
Write-Host "  心理评估量表 API 测试" -ForegroundColor Cyan
Write-Host "===============================================" -ForegroundColor Cyan
Write-Host ""

# 步骤1：注册测试用户
Write-Host "[1/7] 注册测试用户..." -ForegroundColor Yellow
$registerData = @{
    email = "test_$(Get-Random)@example.com"
    password = "test123456"
    name = "测试用户"
} | ConvertTo-Json

try {
    $registerResponse = Invoke-RestMethod -Uri "$baseUrl/auth/register" -Method Post `
        -ContentType "application/json" -Body $registerData
    Write-Host "✅ 注册成功: $($registerResponse.email)" -ForegroundColor Green
} catch {
    Write-Host "❌ 注册失败: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

# 步骤2：登录获取Token
Write-Host "`n[2/7] 登录获取Token..." -ForegroundColor Yellow
$loginData = @{
    username = $registerResponse.email
    password = "test123456"
}

try {
    $loginResponse = Invoke-RestMethod -Uri "$baseUrl/auth/login" -Method Post `
        -ContentType "application/x-www-form-urlencoded" -Body $loginData
    $token = $loginResponse.access_token
    Write-Host "✅ 登录成功，Token: $($token.Substring(0,20))..." -ForegroundColor Green
} catch {
    Write-Host "❌ 登录失败: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

$headers = @{
    "Authorization" = "Bearer $token"
    "Content-Type" = "application/json"
}

# 步骤3：获取量表列表
Write-Host "`n[3/7] 获取量表列表..." -ForegroundColor Yellow
try {
    $templates = Invoke-RestMethod -Uri "$baseUrl/assessments/templates" -Method Get -Headers $headers
    Write-Host "✅ 获取成功，共 $($templates.Count) 个量表:" -ForegroundColor Green
    foreach ($template in $templates) {
        Write-Host "   - $($template.name) ($($template.total_questions)题)" -ForegroundColor Cyan
    }
} catch {
    Write-Host "❌ 获取失败: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

# 步骤4：获取PHQ-9量表详情
Write-Host "`n[4/7] 获取PHQ-9量表详情..." -ForegroundColor Yellow
try {
    $templateDetail = Invoke-RestMethod -Uri "$baseUrl/assessments/templates/1" -Method Get -Headers $headers
    Write-Host "✅ 获取成功:" -ForegroundColor Green
    Write-Host "   量表名称: $($templateDetail.name)" -ForegroundColor Cyan
    Write-Host "   题目数量: $($templateDetail.questions.Count)" -ForegroundColor Cyan
    Write-Host "   评分范围: $($templateDetail.scoring_rules.min_score)-$($templateDetail.scoring_rules.max_score)" -ForegroundColor Cyan
} catch {
    Write-Host "❌ 获取失败: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

# 步骤5：提交测评（模拟答案）
Write-Host "`n[5/7] 提交PHQ-9测评..." -ForegroundColor Yellow

# 构建答案（模拟中度抑郁：总分15）
$answers = @()
for ($i = 1; $i -le 9; $i++) {
    $answers += @{
        question_id = $i
        answer_value = if ($i -le 5) { 2 } else { 1 }  # 前5题选2分，后4题选1分，总计14分
    }
}

$submitData = @{
    template_id = 1
    answers = $answers
} | ConvertTo-Json -Depth 10

try {
    $submitResponse = Invoke-RestMethod -Uri "$baseUrl/assessments/submit" -Method Post `
        -Headers $headers -Body $submitData
    Write-Host "✅ 提交成功:" -ForegroundColor Green
    Write-Host "   结果ID: $($submitResponse.id)" -ForegroundColor Cyan
    Write-Host "   总分: $($submitResponse.total_score)" -ForegroundColor Cyan
    Write-Host "   等级: $($submitResponse.result_level)" -ForegroundColor Cyan
    Write-Host "   解释: $($submitResponse.interpretation)" -ForegroundColor Cyan
    $resultId = $submitResponse.id
} catch {
    Write-Host "❌ 提交失败: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

# 步骤6：获取测评历史
Write-Host "`n[6/7] 获取测评历史..." -ForegroundColor Yellow
try {
    $results = Invoke-RestMethod -Uri "$baseUrl/assessments/results" -Method Get -Headers $headers
    Write-Host "✅ 获取成功，共 $($results.Count) 条记录:" -ForegroundColor Green
    foreach ($result in $results) {
        Write-Host "   - $($result.template_name): $($result.total_score)分 ($($result.result_level))" -ForegroundColor Cyan
    }
} catch {
    Write-Host "❌ 获取失败: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

# 步骤7：获取测评详情
Write-Host "`n[7/7] 获取测评详情..." -ForegroundColor Yellow
try {
    $resultDetail = Invoke-RestMethod -Uri "$baseUrl/assessments/results/$resultId" -Method Get -Headers $headers
    Write-Host "✅ 获取成功:" -ForegroundColor Green
    Write-Host "   量表: $($resultDetail.template_name)" -ForegroundColor Cyan
    Write-Host "   总分: $($resultDetail.total_score)" -ForegroundColor Cyan
    Write-Host "   等级: $($resultDetail.result_level)" -ForegroundColor Cyan
    Write-Host "   答题数: $($resultDetail.answers.Count)" -ForegroundColor Cyan
} catch {
    Write-Host "❌ 获取失败: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

# 完成
Write-Host "`n===============================================" -ForegroundColor Cyan
Write-Host "  OK All tests passed!" -ForegroundColor Green
Write-Host "===============================================" -ForegroundColor Cyan
Write-Host "`nAPI Endpoints:" -ForegroundColor Yellow
Write-Host "  GET  /api/v1/assessments/templates          - Get templates list" -ForegroundColor White
Write-Host "  GET  /api/v1/assessments/templates/{id}     - Get template detail" -ForegroundColor White
Write-Host "  POST /api/v1/assessments/submit             - Submit assessment" -ForegroundColor White
Write-Host "  GET  /api/v1/assessments/results            - Get results history" -ForegroundColor White
Write-Host "  GET  /api/v1/assessments/results/{id}       - Get result detail" -ForegroundColor White
Write-Host "  GET  /api/v1/assessments/statistics         - Get statistics" -ForegroundColor White
Write-Host "`nSwagger Docs: http://localhost:8000/docs" -ForegroundColor Yellow
Write-Host ""
