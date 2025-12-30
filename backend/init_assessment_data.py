"""
心理评估量表初始化数据脚本

包含标准化量表：
1. PHQ-9 (Patient Health Questionnaire-9) - 抑郁症筛查量表
2. GAD-7 (Generalized Anxiety Disorder-7) - 广泛性焦虑障碍量表

运行方式：
python init_assessment_data.py
"""
import sys
import json
from pathlib import Path

# 添加项目根目录到 Python 路径
sys.path.append(str(Path(__file__).parent))

from sqlalchemy.orm import Session
from app.db.session import SessionLocal, engine
from app.db.base import Base
from app.models.assessment import AssessmentTemplate, AssessmentQuestion


def init_database():
    """初始化数据库表"""
    print("🔧 创建数据库表...")
    Base.metadata.create_all(bind=engine)
    print("✅ 数据库表创建完成")


def clear_existing_data(db: Session):
    """清空现有量表数据"""
    print("🗑️  清理现有量表数据...")
    db.query(AssessmentQuestion).delete()
    db.query(AssessmentTemplate).delete()
    db.commit()
    print("✅ 清理完成")


def create_phq9_template(db: Session):
    """创建 PHQ-9 抑郁症筛查量表"""
    print("\n📋 创建 PHQ-9 抑郁症筛查量表...")
    
    # 评分规则
    scoring_rules = {
        "min_score": 0,
        "max_score": 27,
        "levels": [
            {"range": [0, 4], "level": "无抑郁或极轻微", "severity": "minimal"},
            {"range": [5, 9], "level": "轻度抑郁", "severity": "mild"},
            {"range": [10, 14], "level": "中度抑郁", "severity": "moderate"},
            {"range": [15, 19], "level": "中重度抑郁", "severity": "moderately_severe"},
            {"range": [20, 27], "level": "重度抑郁", "severity": "severe"}
        ]
    }
    
    # 结果解释规则
    interpretation_rules = {
        "minimal": {
            "description": "您目前没有明显的抑郁症状，心理状态良好。",
            "recommendations": [
                "保持规律的作息和健康的生活方式",
                "适当运动，保持社交活动",
                "如有需要，可随时进行心理咨询"
            ]
        },
        "mild": {
            "description": "您可能存在轻度抑郁倾向，建议关注自己的情绪状态。",
            "recommendations": [
                "尝试与信任的朋友或家人交流感受",
                "保持规律作息，增加户外活动",
                "学习压力管理和放松技巧",
                "如症状持续，建议咨询心理专业人士"
            ]
        },
        "moderate": {
            "description": "您可能存在中度抑郁症状，建议寻求专业帮助。",
            "recommendations": [
                "建议尽快咨询心理医生或心理咨询师",
                "考虑进行心理治疗（如认知行为疗法）",
                "保持规律作息，避免独处",
                "与亲友保持联系，寻求情感支持"
            ]
        },
        "moderately_severe": {
            "description": "您的抑郁症状较为严重，强烈建议寻求专业治疗。",
            "recommendations": [
                "请尽快就医，咨询精神科医生或心理医生",
                "可能需要药物治疗配合心理治疗",
                "避免独处，确保有人陪伴和支持",
                "必要时拨打心理援助热线：400-161-9995"
            ]
        },
        "severe": {
            "description": "您存在严重的抑郁症状，请立即寻求专业医疗帮助。",
            "recommendations": [
                "请立即就医，前往精神科或心理科就诊",
                "告知家人或朋友您的状况，寻求陪伴",
                "如有自伤或自杀念头，请立即拨打急救电话或心理危机干预热线",
                "24小时心理援助热线：400-161-9995",
                "生命热线：400-821-1215"
            ]
        }
    }
    
    # 创建模板
    template = AssessmentTemplate(
        name="PHQ-9 抑郁症筛查量表",
        description="患者健康问卷（PHQ-9）是一个简短、有效的抑郁症筛查工具，广泛应用于临床和社区筛查。该量表由9个问题组成，对应DSM-IV抑郁症诊断标准的9个症状。",
        category="depression",
        total_questions=9,
        scoring_rules=json.dumps(scoring_rules, ensure_ascii=False),
        interpretation_rules=json.dumps(interpretation_rules, ensure_ascii=False),
        is_active=True
    )
    db.add(template)
    db.flush()  # 获取 template.id
    
    # PHQ-9 题目（中文标准版）
    questions_data = [
        {
            "number": 1,
            "text": "做事时提不起劲或没有兴趣",
            "options": [
                {"value": 0, "label": "完全不会"},
                {"value": 1, "label": "好几天"},
                {"value": 2, "label": "一半以上的时间"},
                {"value": 3, "label": "几乎每天"}
            ]
        },
        {
            "number": 2,
            "text": "感到心情低落、沮丧或绝望",
            "options": [
                {"value": 0, "label": "完全不会"},
                {"value": 1, "label": "好几天"},
                {"value": 2, "label": "一半以上的时间"},
                {"value": 3, "label": "几乎每天"}
            ]
        },
        {
            "number": 3,
            "text": "入睡困难、睡不安稳或睡眠过多",
            "options": [
                {"value": 0, "label": "完全不会"},
                {"value": 1, "label": "好几天"},
                {"value": 2, "label": "一半以上的时间"},
                {"value": 3, "label": "几乎每天"}
            ]
        },
        {
            "number": 4,
            "text": "感到疲倦或没有活力",
            "options": [
                {"value": 0, "label": "完全不会"},
                {"value": 1, "label": "好几天"},
                {"value": 2, "label": "一半以上的时间"},
                {"value": 3, "label": "几乎每天"}
            ]
        },
        {
            "number": 5,
            "text": "食欲不振或吃太多",
            "options": [
                {"value": 0, "label": "完全不会"},
                {"value": 1, "label": "好几天"},
                {"value": 2, "label": "一半以上的时间"},
                {"value": 3, "label": "几乎每天"}
            ]
        },
        {
            "number": 6,
            "text": "觉得自己很糟糕，或觉得自己很失败，让自己或家人失望",
            "options": [
                {"value": 0, "label": "完全不会"},
                {"value": 1, "label": "好几天"},
                {"value": 2, "label": "一半以上的时间"},
                {"value": 3, "label": "几乎每天"}
            ]
        },
        {
            "number": 7,
            "text": "对事物专注有困难，例如看报纸或看电视时",
            "options": [
                {"value": 0, "label": "完全不会"},
                {"value": 1, "label": "好几天"},
                {"value": 2, "label": "一半以上的时间"},
                {"value": 3, "label": "几乎每天"}
            ]
        },
        {
            "number": 8,
            "text": "动作或说话速度缓慢到别人已经察觉；或正好相反——烦躁或坐立不安、动来动去的情况更胜于平常",
            "options": [
                {"value": 0, "label": "完全不会"},
                {"value": 1, "label": "好几天"},
                {"value": 2, "label": "一半以上的时间"},
                {"value": 3, "label": "几乎每天"}
            ]
        },
        {
            "number": 9,
            "text": "有不如死掉或用某种方式伤害自己的念头",
            "options": [
                {"value": 0, "label": "完全不会"},
                {"value": 1, "label": "好几天"},
                {"value": 2, "label": "一半以上的时间"},
                {"value": 3, "label": "几乎每天"}
            ]
        }
    ]
    
    # 创建题目
    for q_data in questions_data:
        question = AssessmentQuestion(
            template_id=template.id,
            question_number=q_data["number"],
            question_text=q_data["text"],
            options=json.dumps(q_data["options"], ensure_ascii=False)
        )
        db.add(question)
    
    db.commit()
    print(f"✅ PHQ-9 量表创建成功 (ID: {template.id})")
    return template


def create_gad7_template(db: Session):
    """创建 GAD-7 焦虑自评量表"""
    print("\n📋 创建 GAD-7 焦虑自评量表...")
    
    # 评分规则
    scoring_rules = {
        "min_score": 0,
        "max_score": 21,
        "levels": [
            {"range": [0, 4], "level": "无焦虑或极轻微", "severity": "minimal"},
            {"range": [5, 9], "level": "轻度焦虑", "severity": "mild"},
            {"range": [10, 14], "level": "中度焦虑", "severity": "moderate"},
            {"range": [15, 21], "level": "重度焦虑", "severity": "severe"}
        ]
    }
    
    # 结果解释规则
    interpretation_rules = {
        "minimal": {
            "description": "您目前没有明显的焦虑症状，心理状态良好。",
            "recommendations": [
                "保持良好的生活习惯和心态",
                "适当运动，保持身心健康",
                "学习放松技巧，如深呼吸、冥想等"
            ]
        },
        "mild": {
            "description": "您可能存在轻度焦虑情绪，这是正常的，但需要关注。",
            "recommendations": [
                "尝试找出焦虑的来源并面对它",
                "练习放松技巧，如渐进性肌肉放松",
                "保持规律运动，如散步、瑜伽",
                "与朋友倾诉，寻求情感支持",
                "如持续2周以上，建议咨询心理专业人士"
            ]
        },
        "moderate": {
            "description": "您存在中度焦虑症状，建议寻求专业帮助。",
            "recommendations": [
                "建议咨询心理医生或心理咨询师",
                "考虑进行认知行为疗法（CBT）",
                "学习焦虑管理技巧",
                "保持规律作息，避免咖啡因和酒精",
                "适当运动有助于缓解焦虑"
            ]
        },
        "severe": {
            "description": "您的焦虑症状较为严重，强烈建议尽快寻求专业治疗。",
            "recommendations": [
                "请尽快就医，咨询精神科或心理科医生",
                "可能需要药物治疗配合心理治疗",
                "避免自我封闭，寻求家人朋友支持",
                "如焦虑严重影响日常生活，请立即就医",
                "心理援助热线：400-161-9995"
            ]
        }
    }
    
    # 创建模板
    template = AssessmentTemplate(
        name="GAD-7 焦虑自评量表",
        description="广泛性焦虑障碍量表（GAD-7）是一个简短、有效的焦虑症筛查工具。该量表由7个问题组成，用于评估过去两周内焦虑症状的频率。",
        category="anxiety",
        total_questions=7,
        scoring_rules=json.dumps(scoring_rules, ensure_ascii=False),
        interpretation_rules=json.dumps(interpretation_rules, ensure_ascii=False),
        is_active=True
    )
    db.add(template)
    db.flush()
    
    # GAD-7 题目（中文标准版）
    questions_data = [
        {
            "number": 1,
            "text": "感觉紧张、焦虑或急切",
            "options": [
                {"value": 0, "label": "完全不会"},
                {"value": 1, "label": "好几天"},
                {"value": 2, "label": "一半以上的时间"},
                {"value": 3, "label": "几乎每天"}
            ]
        },
        {
            "number": 2,
            "text": "无法停止或控制担忧",
            "options": [
                {"value": 0, "label": "完全不会"},
                {"value": 1, "label": "好几天"},
                {"value": 2, "label": "一半以上的时间"},
                {"value": 3, "label": "几乎每天"}
            ]
        },
        {
            "number": 3,
            "text": "对各种各样的事情担忧过多",
            "options": [
                {"value": 0, "label": "完全不会"},
                {"value": 1, "label": "好几天"},
                {"value": 2, "label": "一半以上的时间"},
                {"value": 3, "label": "几乎每天"}
            ]
        },
        {
            "number": 4,
            "text": "很难放松下来",
            "options": [
                {"value": 0, "label": "完全不会"},
                {"value": 1, "label": "好几天"},
                {"value": 2, "label": "一半以上的时间"},
                {"value": 3, "label": "几乎每天"}
            ]
        },
        {
            "number": 5,
            "text": "由于不安而无法静坐",
            "options": [
                {"value": 0, "label": "完全不会"},
                {"value": 1, "label": "好几天"},
                {"value": 2, "label": "一半以上的时间"},
                {"value": 3, "label": "几乎每天"}
            ]
        },
        {
            "number": 6,
            "text": "变得容易烦恼或易怒",
            "options": [
                {"value": 0, "label": "完全不会"},
                {"value": 1, "label": "好几天"},
                {"value": 2, "label": "一半以上的时间"},
                {"value": 3, "label": "几乎每天"}
            ]
        },
        {
            "number": 7,
            "text": "感到似乎将有可怕的事情发生而害怕",
            "options": [
                {"value": 0, "label": "完全不会"},
                {"value": 1, "label": "好几天"},
                {"value": 2, "label": "一半以上的时间"},
                {"value": 3, "label": "几乎每天"}
            ]
        }
    ]
    
    # 创建题目
    for q_data in questions_data:
        question = AssessmentQuestion(
            template_id=template.id,
            question_number=q_data["number"],
            question_text=q_data["text"],
            options=json.dumps(q_data["options"], ensure_ascii=False)
        )
        db.add(question)
    
    db.commit()
    print(f"✅ GAD-7 量表创建成功 (ID: {template.id})")
    return template


def main():
    """主函数"""
    print("=" * 60)
    print("🏥 心理评估量表数据初始化")
    print("=" * 60)
    
    # 初始化数据库
    init_database()
    
    # 创建数据库会话
    db = SessionLocal()
    
    try:
        # 清空现有数据（可选）
        clear_existing_data(db)
        
        # 创建量表
        phq9 = create_phq9_template(db)
        gad7 = create_gad7_template(db)
        
        print("\n" + "=" * 60)
        print("✅ 所有量表创建成功！")
        print("=" * 60)
        print(f"\n📊 已创建量表：")
        print(f"  1. {phq9.name} (ID: {phq9.id})")
        print(f"  2. {gad7.name} (ID: {gad7.id})")
        print("\n💡 提示：")
        print("  - PHQ-9: 用于抑郁症筛查，总分0-27分")
        print("  - GAD-7: 用于焦虑症筛查，总分0-21分")
        print("\n🚀 可以开始使用量表功能了！")
        
    except Exception as e:
        print(f"\n❌ 错误：{e}")
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    main()
