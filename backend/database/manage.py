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
import os
import shutil
import sqlite3
from pathlib import Path
from datetime import datetime

import typer
from dotenv import load_dotenv

# 加载 .env 文件
load_dotenv()

# 将 'backend' 目录添加到 Python 路径，以便正确导入 app 模块
BACKEND_DIR = Path(__file__).parent.parent
sys.path.insert(0, str(BACKEND_DIR))

# 保证 manage 命令在任意 cwd 下都写入 backend/mental_health.db
raw_database_url = os.getenv("DATABASE_URL", "")
if raw_database_url.startswith("sqlite:///./"):
    sqlite_file = raw_database_url.replace("sqlite:///./", "", 1)
    sqlite_abs_path = (BACKEND_DIR / sqlite_file).resolve().as_posix()
    os.environ["DATABASE_URL"] = f"sqlite:///{sqlite_abs_path}"

from app.db.session import SessionLocal, engine
from app.db.base import Base
from database.assessment_seeders import clear_assessment_data, seed_assessment_templates
from database.sqlite_migrations import run_sqlite_migrations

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
    """获取数据库会话（context manager，确保会话在使用完毕后总是被关闭）"""
    from contextlib import contextmanager

    @contextmanager
    def _session():
        db = SessionLocal()
        try:
            yield db
        finally:
            db.close()

    return _session()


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
                clear_assessment_data(db)
                typer.secho("✅ 清理完成", fg=typer.colors.GREEN)

            seed_assessment_templates(
                db,
                echo=typer.echo,
                secho=lambda msg: typer.secho(msg, fg=typer.colors.GREEN),
            )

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
    filename: str | None = typer.Argument(None, help="要恢复的备份文件名 (默认恢复最新)")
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

    try:
        typer.echo(f"📂 正在连接数据库: {DB_FILE}")
        run_sqlite_migrations(
            DB_FILE,
            echo=typer.echo,
            secho=lambda msg: typer.secho(msg, fg=typer.colors.GREEN),
        )

    except sqlite3.Error as e:
        typer.secho(f"❌ 迁移失败: {e}", fg=typer.colors.RED)
        raise typer.Exit(code=1)


@app.command(name="dedup-templates", help="清理数据库中重复的量表模板，每个模板名称只保留最早的一条记录")
def dedup_assessment_templates():
    """
    扫描并删除重复的量表模板（按名称去重）。
    对于同名量表，保留 ID 最小（最早创建）的那条记录，其余删除。
    """
    if not DB_FILE.exists():
        typer.secho(f"❌ 数据库文件不存在: {DB_FILE}", fg=typer.colors.RED)
        raise typer.Exit(code=1)

    conn = sqlite3.connect(str(DB_FILE))
    cursor = conn.cursor()
    try:
        # 找出每个名称中 ID 最小的那条
        cursor.execute("""
            SELECT name, COUNT(*) as cnt, MIN(id) as keep_id
            FROM assessment_templates
            GROUP BY name
            HAVING cnt > 1
        """)
        duplicates = cursor.fetchall()

        if not duplicates:
            typer.secho("✅ 没有发现重复的量表模板。", fg=typer.colors.GREEN)
            return

        total_deleted = 0
        for name, cnt, keep_id in duplicates:
            typer.echo(f"🔍 发现重复量表「{name}」共 {cnt} 条，保留 ID={keep_id}，删除其余 {cnt - 1} 条")
            # 先删除关联的题目（外键级联可能不生效，手动清理）
            cursor.execute("""
                DELETE FROM assessment_questions
                WHERE template_id IN (
                    SELECT id FROM assessment_templates
                    WHERE name = ? AND id != ?
                )
            """, (name, keep_id))
            # 再删除重复的模板
            cursor.execute("""
                DELETE FROM assessment_templates
                WHERE name = ? AND id != ?
            """, (name, keep_id))
            total_deleted += cnt - 1

        conn.commit()
        typer.secho(f"✅ 清理完成，共删除 {total_deleted} 条重复量表记录。", fg=typer.colors.GREEN)
    except sqlite3.Error as e:
        typer.secho(f"❌ 清理失败: {e}", fg=typer.colors.RED)
        conn.rollback()
        raise typer.Exit(code=1)
    finally:
        conn.close()


if __name__ == "__main__":
    app()
