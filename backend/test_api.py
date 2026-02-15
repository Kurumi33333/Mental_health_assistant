"""测试 API 端点"""
import sys
sys.path.insert(0, '.')

from app.db.session import SessionLocal
from app.services.assessment_service import AssessmentService

db = SessionLocal()
try:
    template = AssessmentService.get_template_detail(db, 3)
    print(f'成功获取量表: {template.name}')
    print(f'题目数: {len(template.questions)}')
    print(f'scoring_rules type: {type(template.scoring_rules)}')
    print(f'scoring_rules: {template.scoring_rules}')
    
    # 测试序列化
    import json
    if template.scoring_rules:
        try:
            rules = json.loads(template.scoring_rules)
            print(f'解析成功: {rules}')
        except Exception as e:
            print(f'JSON 解析失败: {e}')
            
except Exception as e:
    print(f'错误: {type(e).__name__}: {e}')
    import traceback
    traceback.print_exc()
finally:
    db.close()
