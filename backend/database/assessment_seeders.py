"""Assessment template seeding utilities."""

from __future__ import annotations

import json
from collections.abc import Callable

from sqlalchemy.orm import Session

from app.models.assessment import AssessmentQuestion, AssessmentTemplate

EchoFn = Callable[[str], None]
SechoFn = Callable[[str], None]


ASSESSMENT_TEMPLATE_DATA = [
    {
        "name": "PHQ-9 抑郁症筛查量表",
        "description": "患者健康问卷（PHQ-9）是一个简短、有效的抑郁症筛查工具，用于评估过去两周内抑郁症状的频率和严重程度。",
        "category": "depression",
        "track": "standard",
        "scoring_rules": {
            "min_score": 0,
            "max_score": 27,
            "levels": [
                {"range": [0, 4], "level": "无抑郁或极轻微", "severity": "minimal"},
                {"range": [5, 9], "level": "轻度抑郁", "severity": "mild"},
                {"range": [10, 14], "level": "中度抑郁", "severity": "moderate"},
                {"range": [15, 19], "level": "中重度抑郁", "severity": "moderately_severe"},
                {"range": [20, 27], "level": "重度抑郁", "severity": "severe"},
            ],
        },
        "interpretation_rules": {
            "minimal": {
                "description": "您目前没有明显的抑郁症状，心理状态良好。",
                "recommendations": ["保持规律的作息和健康的生活方式", "适当运动，保持社交活动"],
            },
            "mild": {
                "description": "您可能存在轻度抑郁倾向，建议关注自己的情绪状态。",
                "recommendations": [
                    "尝试与信任的朋友或家人交流感受",
                    "学习压力管理和放松技巧",
                    "如症状持续，建议咨询心理专业人士",
                ],
            },
            "moderate": {
                "description": "您可能存在中度抑郁症状，建议寻求专业帮助。",
                "recommendations": ["建议尽快咨询心理医生或心理咨询师", "考虑进行心理治疗（如认知行为疗法）"],
            },
            "moderately_severe": {
                "description": "您的抑郁症状较为严重，强烈建议寻求专业治疗。",
                "recommendations": [
                    "请尽快就医，咨询精神科医生或心理医生",
                    "可能需要药物治疗配合心理治疗",
                    "必要时拨打心理援助热线",
                ],
            },
            "severe": {
                "description": "您存在严重的抑郁症状，请立即寻求专业医疗帮助。",
                "recommendations": [
                    "请立即就医，前往精神科或心理科就诊",
                    "如有自伤或自杀念头，请立即拨打急救电话或心理危机干预热线",
                ],
            },
        },
        "questions": [
            "做事时提不起劲或没有兴趣",
            "感到心情低落、沮丧或绝望",
            "入睡困难、睡不安稳或睡眠过多",
            "感到疲倦或没有活力",
            "食欲不振或吃太多",
            "觉得自己很糟糕，或觉得自己很失败，让自己或家人失望",
            "对事物专注有困难，例如看报纸或看电视时",
            "动作或说话速度缓慢到别人已经察觉；或正好相反——烦躁或坐立不安、动来动去的情况更胜于平常",
            "有不如死掉或用某种方式伤害自己的念头",
        ],
        "options": [
            {"value": 0, "label": "完全不会"},
            {"value": 1, "label": "有时"},
            {"value": 2, "label": "一半以上的时间"},
            {"value": 3, "label": "几乎每天"},
        ],
    },
    {
        "name": "GAD-7 焦虑自评量表",
        "description": "广泛性焦虑障碍量表（GAD-7）是一个简短、有效的焦虑症筛查工具，用于评估过去两周内焦虑症状的频率。",
        "category": "anxiety",
        "track": "standard",
        "scoring_rules": {
            "min_score": 0,
            "max_score": 21,
            "levels": [
                {"range": [0, 4], "level": "无焦虑或极轻微", "severity": "minimal"},
                {"range": [5, 9], "level": "轻度焦虑", "severity": "mild"},
                {"range": [10, 14], "level": "中度焦虑", "severity": "moderate"},
                {"range": [15, 21], "level": "重度焦虑", "severity": "severe"},
            ],
        },
        "interpretation_rules": {
            "minimal": {
                "description": "您目前没有明显的焦虑症状。",
                "recommendations": ["保持良好的生活习惯和心态", "学习放松技巧，如深呼吸、冥想等"],
            },
            "mild": {
                "description": "您可能存在轻度焦虑情绪，建议关注。",
                "recommendations": ["尝试找出焦虑的来源并面对它", "练习放松技巧", "如持续2周以上，建议咨询心理专业人士"],
            },
            "moderate": {
                "description": "您存在中度焦虑症状，建议寻求专业帮助。",
                "recommendations": ["建议咨询心理医生或心理咨询师", "考虑进行认知行为疗法（CBT）"],
            },
            "severe": {
                "description": "您的焦虑症状较为严重，强烈建议尽快寻求专业治疗。",
                "recommendations": ["请尽快就医，咨询精神科或心理科医生", "可能需要药物治疗配合心理治疗"],
            },
        },
        "questions": [
            "感觉紧张、焦虑或急切",
            "无法停止或控制担忧",
            "对各种各样的事情担忧过多",
            "很难放松下来",
            "由于不安而无法静坐",
            "变得容易烦恼或易怒",
            "感到似乎将有可怕的事情发生而害怕",
        ],
        "options": [
            {"value": 0, "label": "完全不会"},
            {"value": 1, "label": "有时"},
            {"value": 2, "label": "一半以上的时间"},
            {"value": 3, "label": "几乎每天"},
        ],
    },
    {
        "name": "PHQ-2 抑郁快速筛查",
        "description": "PHQ-2 用于快速筛查近两周抑郁核心症状，可作为深度量表前置入口。",
        "category": "depression",
        "track": "quick",
        "scoring_rules": {
            "min_score": 0,
            "max_score": 6,
            "levels": [
                {"range": [0, 1], "level": "低风险", "severity": "minimal"},
                {"range": [2, 2], "level": "轻度风险", "severity": "mild"},
                {"range": [3, 4], "level": "中度风险", "severity": "moderate"},
                {"range": [5, 6], "level": "高风险", "severity": "severe"},
            ],
        },
        "interpretation_rules": {
            "minimal": {
                "description": "目前抑郁风险较低。",
                "recommendations": ["保持规律作息", "如情绪持续波动可定期复测"],
            },
            "mild": {
                "description": "存在轻度抑郁风险信号。",
                "recommendations": ["建议关注近两周情绪变化", "可进一步完成 PHQ-9 深度测评"],
            },
            "moderate": {
                "description": "存在中度抑郁风险，建议进一步评估。",
                "recommendations": ["建议尽快完成 PHQ-9 深度测评", "必要时咨询心理专业人士"],
            },
            "severe": {
                "description": "抑郁风险较高，建议及时寻求专业支持。",
                "recommendations": ["建议尽快联系心理咨询师或医生", "如有自伤念头请立即寻求紧急帮助"],
            },
        },
        "questions": ["做事时提不起劲或没有兴趣", "感到心情低落、沮丧或绝望"],
        "options": [
            {"value": 0, "label": "完全不会"},
            {"value": 1, "label": "有时"},
            {"value": 2, "label": "一半以上的时间"},
            {"value": 3, "label": "几乎每天"},
        ],
    },
    {
        "name": "GAD-2 焦虑快速筛查",
        "description": "GAD-2 用于快速筛查近两周焦虑核心症状，可作为深度量表前置入口。",
        "category": "anxiety",
        "track": "quick",
        "scoring_rules": {
            "min_score": 0,
            "max_score": 6,
            "levels": [
                {"range": [0, 1], "level": "低风险", "severity": "minimal"},
                {"range": [2, 2], "level": "轻度风险", "severity": "mild"},
                {"range": [3, 4], "level": "中度风险", "severity": "moderate"},
                {"range": [5, 6], "level": "高风险", "severity": "severe"},
            ],
        },
        "interpretation_rules": {
            "minimal": {
                "description": "目前焦虑风险较低。",
                "recommendations": ["继续保持健康作息", "可通过呼吸放松练习降低日常压力"],
            },
            "mild": {
                "description": "存在轻度焦虑风险信号。",
                "recommendations": ["观察触发焦虑的情境", "建议完成 GAD-7 深度测评"],
            },
            "moderate": {
                "description": "存在中度焦虑风险，建议进一步评估。",
                "recommendations": ["建议完成 GAD-7 深度测评", "必要时咨询心理专业人士"],
            },
            "severe": {
                "description": "焦虑风险较高，建议尽快寻求专业支持。",
                "recommendations": ["建议尽快联系心理咨询师或医生", "若影响日常功能请尽快就医"],
            },
        },
        "questions": ["感觉紧张、焦虑或急切", "无法停止或控制担忧"],
        "options": [
            {"value": 0, "label": "完全不会"},
            {"value": 1, "label": "有时"},
            {"value": 2, "label": "一半以上的时间"},
            {"value": 3, "label": "几乎每天"},
        ],
    },
    {
        "name": "PSS-10 压力量表",
        "description": "知觉压力量表（PSS-10）用于评估近一个月感受到的压力水平。",
        "category": "stress",
        "track": "standard",
        "scoring_rules": {
            "min_score": 0,
            "max_score": 40,
            "levels": [
                {"range": [0, 13], "level": "低压力", "severity": "minimal"},
                {"range": [14, 19], "level": "轻度压力", "severity": "mild"},
                {"range": [20, 26], "level": "中度压力", "severity": "moderate"},
                {"range": [27, 40], "level": "高压力", "severity": "severe"},
            ],
        },
        "interpretation_rules": {
            "minimal": {
                "description": "当前主观压力水平较低。",
                "recommendations": ["继续保持健康的压力管理习惯", "维持睡眠和运动节奏"],
            },
            "mild": {
                "description": "近期存在一定压力，建议持续关注。",
                "recommendations": ["每天安排 10-15 分钟放松练习", "尝试将任务拆分并设定优先级"],
            },
            "moderate": {
                "description": "压力水平偏高，建议积极干预。",
                "recommendations": ["建议进行规律运动和放松训练", "必要时寻求心理咨询支持"],
            },
            "severe": {
                "description": "压力水平较高，可能影响身心状态。",
                "recommendations": ["建议尽快寻求专业支持", "如出现明显失眠或情绪失控请及时就医"],
            },
        },
        "questions": [
            "你是否因为突发事件而感到心烦意乱？",
            "你是否感到无法控制生活中重要的事情？",
            "你是否感到紧张和“压力很大”？",
            "你是否有信心处理个人问题？",
            "你是否觉得事情按你的意愿发展？",
            "你是否觉得无法应对所有必须完成的事情？",
            "你是否能控制生活中的烦恼？",
            "你是否觉得自己掌控局面？",
            "你是否因无法控制的事情而生气？",
            "你是否觉得困难堆积到无法克服？",
        ],
        "options": [
            {"value": 0, "label": "从不"},
            {"value": 1, "label": "几乎不"},
            {"value": 2, "label": "有时"},
            {"value": 3, "label": "经常"},
            {"value": 4, "label": "总是"},
        ],
    },
    {
        "name": "ISI 失眠严重度指数",
        "description": "ISI 用于评估近两周失眠症状及其对日间功能的影响。",
        "category": "sleep",
        "track": "standard",
        "scoring_rules": {
            "min_score": 0,
            "max_score": 28,
            "levels": [
                {"range": [0, 7], "level": "无明显失眠", "severity": "minimal"},
                {"range": [8, 14], "level": "轻度失眠", "severity": "mild"},
                {"range": [15, 21], "level": "中度失眠", "severity": "moderate"},
                {"range": [22, 28], "level": "重度失眠", "severity": "severe"},
            ],
        },
        "interpretation_rules": {
            "minimal": {
                "description": "睡眠状态整体较好。",
                "recommendations": ["保持稳定睡眠节律", "减少睡前电子设备使用"],
            },
            "mild": {
                "description": "存在轻度睡眠困扰。",
                "recommendations": ["尝试固定入睡与起床时间", "避免下午和晚间摄入咖啡因"],
            },
            "moderate": {
                "description": "睡眠问题已较明显，建议积极调整。",
                "recommendations": ["建议进行睡眠卫生管理", "必要时咨询睡眠或心理专业人士"],
            },
            "severe": {
                "description": "失眠困扰较重，建议尽快寻求专业帮助。",
                "recommendations": ["建议尽快就医评估", "避免自行长期使用助眠药物"],
            },
        },
        "questions": [
            "入睡困难的程度",
            "维持睡眠困难（夜间易醒）的程度",
            "早醒且难以再次入睡的程度",
            "对目前睡眠状况的满意程度",
            "睡眠问题对日间功能影响程度",
            "他人注意到你睡眠问题的程度",
            "你对睡眠问题的担忧或困扰程度",
        ],
        "options": [
            {"value": 0, "label": "无"},
            {"value": 1, "label": "轻微"},
            {"value": 2, "label": "中等"},
            {"value": 3, "label": "较重"},
            {"value": 4, "label": "非常严重"},
        ],
    },
    {
        "name": "WHO-5 幸福感指数",
        "description": "WHO-5 用于评估近两周主观幸福感和积极情绪状态。",
        "category": "wellbeing",
        "track": "standard",
        "scoring_rules": {
            "min_score": 0,
            "max_score": 25,
            "levels": [
                {"range": [0, 7], "level": "幸福感偏低", "severity": "severe"},
                {"range": [8, 12], "level": "幸福感较低", "severity": "moderate"},
                {"range": [13, 18], "level": "幸福感一般", "severity": "mild"},
                {"range": [19, 25], "level": "幸福感良好", "severity": "minimal"},
            ],
        },
        "interpretation_rules": {
            "minimal": {
                "description": "你的主观幸福感状态良好。",
                "recommendations": ["继续保持积极的生活节奏", "保持社交与运动习惯"],
            },
            "mild": {
                "description": "你的主观幸福感处于一般水平。",
                "recommendations": ["可以增加让你感到愉悦的活动", "关注休息与压力平衡"],
            },
            "moderate": {
                "description": "你的幸福感近期有所下降。",
                "recommendations": ["建议安排规律作息和运动", "可结合压力与情绪量表进一步评估"],
            },
            "severe": {
                "description": "你的幸福感处于较低水平，建议尽快关注身心状态。",
                "recommendations": ["建议尽快进行更全面的情绪评估", "必要时寻求心理专业支持"],
            },
        },
        "questions": [
            "我感到精神愉快、心情良好",
            "我感到平静和放松",
            "我感到积极、有活力",
            "醒来时我感到神清气爽",
            "我的日常生活中充满让我感兴趣的事",
        ],
        "options": [
            {"value": 0, "label": "从不"},
            {"value": 1, "label": "偶尔"},
            {"value": 2, "label": "少于一半时间"},
            {"value": 3, "label": "超过一半时间"},
            {"value": 4, "label": "大多数时间"},
            {"value": 5, "label": "始终如此"},
        ],
    },
]


def clear_assessment_data(db: Session) -> None:
    """Clear seeded assessment templates and questions."""
    db.query(AssessmentQuestion).delete()
    db.query(AssessmentTemplate).delete()
    db.commit()


def seed_assessment_templates(db: Session, echo: EchoFn, secho: SechoFn) -> None:
    """Insert baseline assessment templates if absent."""
    for item in ASSESSMENT_TEMPLATE_DATA:
        _seed_single_template(db, item, echo, secho)


def _seed_single_template(db: Session, item: dict, echo: EchoFn, secho: SechoFn) -> None:
    name = item["name"]
    echo(f"\n📋 正在创建 {name}...")

    existing = db.query(AssessmentTemplate).filter(AssessmentTemplate.name == name).first()
    if existing:
        secho(f"⚠️  {name} 已存在 (ID: {existing.id})，跳过创建")
        return

    questions = item["questions"]
    options = item["options"]

    template = AssessmentTemplate(
        name=name,
        description=item["description"],
        category=item["category"],
        track=item["track"],
        total_questions=len(questions),
        scoring_rules=json.dumps(item["scoring_rules"], ensure_ascii=False),
        interpretation_rules=json.dumps(item["interpretation_rules"], ensure_ascii=False),
        is_active=True,
    )
    db.add(template)
    db.flush()

    for index, question_text in enumerate(questions, start=1):
        question = AssessmentQuestion(
            template_id=template.id,
            question_number=index,
            question_text=question_text,
            options=json.dumps(options, ensure_ascii=False),
        )
        db.add(question)

    db.commit()
    secho(f"✅ {name} 创建成功 (ID: {template.id})")
