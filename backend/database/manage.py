"""
统一的数据库和应用管理CLI工具。

使用 Typer 构建，提供清晰、自动化的命令行接口。

用法:
    python manage.py --help
    python manage.py init-db
    python manage.py init-data --clear
    python manage.py backup
    python manage.py restore
    python manage.py list-backups
    python manage.py migrate
"""
import sys
import json
import shutil
import sqlite3
from pathlib import Path
from datetime import datetime
from typing import Optional

import typer
from dotenv import load_dotenv
from sqlalchemy.orm import Session

# 加载 .env 文件
load_dotenv()

# 将 'backend' 目录添加到 Python 路径，以便正确导入 app 模块
BACKEND_DIR = Path(__file__).parent.parent
sys.path.insert(0, str(BACKEND_DIR))

from app.db.session import SessionLocal, engine
from app.db.base import Base
from app.models.assessment import AssessmentTemplate, AssessmentQuestion

# --- 配置 ---
DB_FILE = BACKEND_DIR / "mental_health.db"
BACKUP_DIR = Path(__file__).parent / "db_backups"

# 创建 Typer 应用
app = typer.Typer(
    help="🧰 心理健康助手 - 数据库和应用管理工具",
    add_completion=False,
    rich_markup_mode="markdown"
)


# --- 辅助函数 ---
def ensure_backup_dir():
    """确保备份目录存在并包含 .gitignore"""
    BACKUP_DIR.mkdir(exist_ok=True)
    gitignore = BACKUP_DIR / ".gitignore"
    if not gitignore.exists():
        gitignore.write_text("# 忽略所有备份文件\n*.db\n")


def get_db_session():
    """获取数据库会话的上下文管理器"""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# --- 数据库初始化命令 ---
@app.command(name="init-db", help="创建所有数据库表结构 (不会覆盖现有数据)")
def init_db_tables():
    """
    根据 SQLAlchemy 模型创建所有数据库表。
    如果表已存在，则不会执行任何操作。
    """
    typer.echo("🔧 正在创建数据库表...")
    try:
        Base.metadata.create_all(bind=engine)
        typer.secho("✅ 数据库表创建/验证成功！", fg=typer.colors.GREEN)
    except Exception as e:
        typer.secho(f"❌ 创建表失败: {e}", fg=typer.colors.RED)
        raise typer.Exit(code=1)


@app.command(name="init-data", help="初始化心理评估量表的基础数据")
def init_assessment_data(
    clear: bool = typer.Option(False, "--clear", help="在导入前清空现有的量表数据")
):
    """
    向数据库中填充标准化的心理评估量表数据，如 PHQ-9 和 GAD-7。
    """
    typer.echo("=" * 60)
    typer.echo("🏥 正在初始化心理评估量表数据...")
    typer.echo("=" * 60)

    with get_db_session() as db:
        try:
            if clear:
                typer.echo("🗑️  正在清理现有量表数据...")
                db.query(AssessmentQuestion).delete()
                db.query(AssessmentTemplate).delete()
                db.commit()
                typer.secho("✅ 清理完成", fg=typer.colors.GREEN)

            _create_phq9_template(db)
            _create_gad7_template(db)

            typer.echo("\n" + "=" * 60)
            typer.secho("🎉 所有量表数据初始化成功！", fg=typer.colors.BRIGHT_GREEN)
            typer.echo("=" * 60)

        except Exception as e:
            typer.secho(f"\n❌ 错误: {e}", fg=typer.colors.RED)
            db.rollback()
            raise typer.Exit(code=1)


# --- 数据库备份与恢复 ---
@app.command(name="backup", help="创建当前数据库的备份")
def create_db_backup():
    """
    将当前的 SQLite 数据库文件备份到 db_backups 目录。
    备份文件名包含时间戳，并会自动清理旧的备份。
    """
    if not DB_FILE.exists():
        typer.secho(f"❌ 数据库文件不存在: {DB_FILE}", fg=typer.colors.RED)
        raise typer.Exit(code=1)

    ensure_backup_dir()
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    backup_file = BACKUP_DIR / f"mental_health_{timestamp}.db"

    try:
        shutil.copy2(DB_FILE, backup_file)
        file_size = backup_file.stat().st_size
        typer.secho(f"✅ 备份成功!", fg=typer.colors.GREEN)
        typer.echo(f"   - **文件**: {backup_file.name}")
        typer.echo(f"   - **大小**: {file_size:,} 字节")
        
        # 清理旧备份
        backups = sorted(BACKUP_DIR.glob("mental_health_*.db"), reverse=True)
        if len(backups) > 10:
            for old_backup in backups[10:]:
                old_backup.unlink()
                typer.echo(f"   - **清理**: {old_backup.name}")

    except Exception as e:
        typer.secho(f"❌ 备份失败: {e}", fg=typer.colors.RED)
        raise typer.Exit(code=1)


@app.command(name="list-backups", help="列出所有可用的数据库备份")
def list_db_backups():
    """
    按时间倒序列出 db_backups 目录中的所有备份文件。
    """
    ensure_backup_dir()
    backups = sorted(BACKUP_DIR.glob("mental_health_*.db"), reverse=True)

    if not backups:
        typer.secho("📁 没有找到任何备份记录。", fg=typer.colors.YELLOW)
        return

    typer.echo(f"\n📦 找到 {len(backups)} 个备份 (从新到旧):\n")
    for i, backup in enumerate(backups, 1):
        size = backup.stat().st_size
        mtime = datetime.fromtimestamp(backup.stat().st_mtime)
        typer.echo(f"{i}. **{backup.name}**")
        typer.echo(f"   - 大小: {size:,} 字节")
        typer.echo(f"   - 时间: {mtime.strftime('%Y-%m-%d %H:%M:%S')}\n")


@app.command(name="restore", help="从备份文件恢复数据库")
def restore_db_backup(
    filename: Optional[str] = typer.Argument(None, help="要恢复的备份文件名 (默认恢复最新)")
):
    """
    用指定的备份文件覆盖当前的数据库。
    在恢复前，会自动为当前数据库创建一个安全备份。
    """
    ensure_backup_dir()
    backups = sorted(BACKUP_DIR.glob("mental_health_*.db"), reverse=True)

    if not backups:
        typer.secho("❌ 没有备份可用于恢复。", fg=typer.colors.RED)
        raise typer.Exit(code=1)

    backup_file = None
    if filename:
        target_file = BACKUP_DIR / filename
        if not target_file.exists():
            typer.secho(f"❌ 备份文件不存在: {filename}", fg=typer.colors.RED)
            raise typer.Exit(code=1)
        backup_file = target_file
    else:
        backup_file = backups[0]
        typer.echo(f"ℹ️ 未指定文件名，将使用最新备份: {backup_file.name}")

    # 安全备份当前数据库
    if DB_FILE.exists():
        typer.echo("🛡️  检测到当前数据库，正在创建安全备份...")
        safety_backup_name = f"mental_health_before_restore_{datetime.now().strftime('%Y%m%d_%H%M%S')}.db"
        shutil.copy2(DB_FILE, BACKUP_DIR / safety_backup_name)
        typer.echo(f"   - 安全备份已创建: {safety_backup_name}")

    try:
        shutil.copy2(backup_file, DB_FILE)
        typer.secho(f"✅ 恢复成功!", fg=typer.colors.GREEN)
        typer.echo(f"   - **来源**: {backup_file.name}")
        typer.echo(f"   - **目标**: {DB_FILE.name}")
    except Exception as e:
        typer.secho(f"❌ 恢复失败: {e}", fg=typer.colors.RED)
        raise typer.Exit(code=1)


# --- 数据库迁移 ---
@app.command(name="migrate", help="运行简单的数据库迁移脚本")
def run_migrations():
    """
    一个简单的迁移工具，用于应用一次性的 schema 变更。
    当前实现：为 'messages' 表添加 'updated_at' 字段。
    """
    if not DB_FILE.exists():
        typer.secho(f"❌ 数据库文件不存在: {DB_FILE}", fg=typer.colors.RED)
        raise typer.Exit(code=1)

    typer.echo(f"📂 正在连接数据库: {DB_FILE}")
    conn = sqlite3.connect(str(DB_FILE))
    cursor = conn.cursor()

    try:
        cursor.execute("PRAGMA table_info(messages)")
        columns = [col[1] for col in cursor.fetchall()]
        
        if 'updated_at' in columns:
            typer.secho("✅ 'messages' 表的 'updated_at' 字段已存在，无需迁移。", fg=typer.colors.GREEN)
        else:
            typer.echo("🔧 开始迁移：为 'messages' 表添加 'updated_at' 字段...")
            
            # 添加字段
            cursor.execute("ALTER TABLE messages ADD COLUMN updated_at TIMESTAMP")
            
            # 用 created_at 的值填充现有记录
            cursor.execute("UPDATE messages SET updated_at = created_at")
            
            # 添加 NOT NULL 约束（分步操作以兼容 SQLite）
            # 注意：在生产环境中，这需要更复杂的迁移策略
            typer.echo("   - 字段已添加并填充数据。")
            typer.echo("   - 提示: 为确保数据一致性，请在模型中为 updated_at 设置 default 和 onupdate。")

            conn.commit()
            typer.secho("✅ 迁移成功！", fg=typer.colors.GREEN)

    except sqlite3.Error as e:
        typer.secho(f"❌ 迁移失败: {e}", fg=typer.colors.RED)
        conn.rollback()
        raise typer.Exit(code=1)
    finally:
        conn.close()


# --- 量表数据定义 (内部函数) ---
def _create_phq9_template(db: Session):
    """创建 PHQ-9 抑郁症筛查量表"""
    typer.echo("\n📋 正在创建 PHQ-9 抑郁症筛查量表...")
    
    scoring_rules = {
        "min_score": 0, "max_score": 27,
        "levels": [
            {"range": [0, 4], "level": "无抑郁或极轻微", "severity": "minimal"},
            {"range": [5, 9], "level": "轻度抑郁", "severity": "mild"},
            {"range": [10, 14], "level": "中度抑郁", "severity": "moderate"},
            {"range": [15, 19], "level": "中重度抑郁", "severity": "moderately_severe"},
            {"range": [20, 27], "level": "重度抑郁", "severity": "severe"}
        ]
    }
    interpretation_rules = {
        "minimal": {"description": "您目前没有明显的抑郁症状，心理状态良好。", "recommendations": ["保持规律的作息和健康的生活方式", "适当运动，保持社交活动"]},
        "mild": {"description": "您可能存在轻度抑郁倾向，建议关注自己的情绪状态。", "recommendations": ["尝试与信任的朋友或家人交流感受", "学习压力管理和放松技巧", "如症状持续，建议咨询心理专业人士"]},
        "moderate": {"description": "您可能存在中度抑郁症状，建议寻求专业帮助。", "recommendations": ["建议尽快咨询心理医生或心理咨询师", "考虑进行心理治疗（如认知行为疗法）"]},
        "moderately_severe": {"description": "您的抑郁症状较为严重，强烈建议寻求专业治疗。", "recommendations": ["请尽快就医，咨询精神科医生或心理医生", "可能需要药物治疗配合心理治疗", "必要时拨打心理援助热线"]},
        "severe": {"description": "您存在严重的抑郁症状，请立即寻求专业医疗帮助。", "recommendations": ["请立即就医，前往精神科或心理科就诊", "如有自伤或自杀念头，请立即拨打急救电话或心理危机干预热线"]}
    }
    
    template = AssessmentTemplate(
        name="PHQ-9 抑郁症筛查量表",
        description="患者健康问卷（PHQ-9）是一个简短、有效的抑郁症筛查工具，用于评估过去两周内抑郁症状的频率和严重程度。",
        category="depression",
        total_questions=9,
        scoring_rules=json.dumps(scoring_rules, ensure_ascii=False),
        interpretation_rules=json.dumps(interpretation_rules, ensure_ascii=False),
        is_active=True
    )
    db.add(template)
    db.flush()
    
    questions_data = [
        {"number": 1, "text": "做事时提不起劲或没有兴趣"},
        {"number": 2, "text": "感到心情低落、沮丧或绝望"},
        {"number": 3, "text": "入睡困难、睡不安稳或睡眠过多"},
        {"number": 4, "text": "感到疲倦或没有活力"},
        {"number": 5, "text": "食欲不振或吃太多"},
        {"number": 6, "text": "觉得自己很糟糕，或觉得自己很失败，让自己或家人失望"},
        {"number": 7, "text": "对事物专注有困难，例如看报纸或看电视时"},
        {"number": 8, "text": "动作或说话速度缓慢到别人已经察觉；或正好相反——烦躁或坐立不安、动来动去的情况更胜于平常"},
        {"number": 9, "text": "有不如死掉或用某种方式伤害自己的念头"},
    ]
    options = [
        {"value": 0, "label": "完全不会"}, {"value": 1, "label": "有时"},
        {"value": 2, "label": "一半以上的时间"}, {"value": 3, "label": "几乎每天"}
    ]
    
    for q_data in questions_data:
        question = AssessmentQuestion(
            template_id=template.id,
            question_number=q_data["number"],
            question_text=q_data["text"],
            options=json.dumps(options, ensure_ascii=False)
        )
        db.add(question)
    
    db.commit()
    typer.secho(f"✅ PHQ-9 量表创建成功 (ID: {template.id})", fg=typer.colors.GREEN)

def _create_gad7_template(db: Session):
    """创建 GAD-7 焦虑自评量表"""
    typer.echo("\n📋 正在创建 GAD-7 焦虑自评量表...")
    
    scoring_rules = {
        "min_score": 0, "max_score": 21,
        "levels": [
            {"range": [0, 4], "level": "无焦虑或极轻微", "severity": "minimal"},
            {"range": [5, 9], "level": "轻度焦虑", "severity": "mild"},
            {"range": [10, 14], "level": "中度焦虑", "severity": "moderate"},
            {"range": [15, 21], "level": "重度焦虑", "severity": "severe"}
        ]
    }
    interpretation_rules = {
        "minimal": {"description": "您目前没有明显的焦虑症状。", "recommendations": ["保持良好的生活习惯和心态", "学习放松技巧，如深呼吸、冥想等"]},
        "mild": {"description": "您可能存在轻度焦虑情绪，建议关注。", "recommendations": ["尝试找出焦虑的来源并面对它", "练习放松技巧", "如持续2周以上，建议咨询心理专业人士"]},
        "moderate": {"description": "您存在中度焦虑症状，建议寻求专业帮助。", "recommendations": ["建议咨询心理医生或心理咨询师", "考虑进行认知行为疗法（CBT）"]},
        "severe": {"description": "您的焦虑症状较为严重，强烈建议尽快寻求专业治疗。", "recommendations": ["请尽快就医，咨询精神科或心理科医生", "可能需要药物治疗配合心理治疗"]}
    }
    
    template = AssessmentTemplate(
        name="GAD-7 焦虑自评量表",
        description="广泛性焦虑障碍量表（GAD-7）是一个简短、有效的焦虑症筛查工具，用于评估过去两周内焦虑症状的频率。",
        category="anxiety",
        total_questions=7,
        scoring_rules=json.dumps(scoring_rules, ensure_ascii=False),
        interpretation_rules=json.dumps(interpretation_rules, ensure_ascii=False),
        is_active=True
    )
    db.add(template)
    db.flush()
    
    questions_data = [
        {"number": 1, "text": "感觉紧张、焦虑或急切"},
        {"number": 2, "text": "无法停止或控制担忧"},
        {"number": 3, "text": "对各种各样的事情担忧过多"},
        {"number": 4, "text": "很难放松下来"},
        {"number": 5, "text": "由于不安而无法静坐"},
        {"number": 6, "text": "变得容易烦恼或易怒"},
        {"number": 7, "text": "感到似乎将有可怕的事情发生而害怕"},
    ]
    options = [
        {"value": 0, "label": "完全不会"}, {"value": 1, "label": "有时"},
        {"value": 2, "label": "一半以上的时间"}, {"value": 3, "label": "几乎每天"}
    ]
    
    for q_data in questions_data:
        question = AssessmentQuestion(
            template_id=template.id,
            question_number=q_data["number"],
            question_text=q_data["text"],
            options=json.dumps(options, ensure_ascii=False)
        )
        db.add(question)
    
    db.commit()
    typer.secho(f"✅ GAD-7 量表创建成功 (ID: {template.id})", fg=typer.colors.GREEN)


if __name__ == "__main__":
    app()
