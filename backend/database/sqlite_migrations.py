"""SQLite migration helpers for manage.py."""

from __future__ import annotations

import sqlite3
from pathlib import Path
from collections.abc import Callable

EchoFn = Callable[[str], None]
SechoFn = Callable[[str], None]


def run_sqlite_migrations(db_file: Path, echo: EchoFn, secho: SechoFn) -> None:
    """Run idempotent sqlite migrations used by the project."""
    conn = sqlite3.connect(str(db_file))
    cursor = conn.cursor()

    try:
        _migrate_messages_updated_at(cursor, conn, echo, secho)
        _migrate_users_password_changed_at(cursor, conn, echo, secho)
        _migrate_messages_status(cursor, conn, echo, secho)
        _migrate_assessment_templates_track(cursor, conn, echo, secho)
    except sqlite3.Error:
        conn.rollback()
        raise
    finally:
        conn.close()


def _migrate_messages_updated_at(cursor: sqlite3.Cursor, conn: sqlite3.Connection, echo: EchoFn, secho: SechoFn) -> None:
    cursor.execute("PRAGMA table_info(messages)")
    columns = [col[1] for col in cursor.fetchall()]

    if "updated_at" not in columns:
        echo("🔧 开始迁移：为 'messages' 表添加 'updated_at' 字段...")
        cursor.execute("ALTER TABLE messages ADD COLUMN updated_at TIMESTAMP")
        cursor.execute("UPDATE messages SET updated_at = created_at")
        conn.commit()
        secho("✅ messages.updated_at 迁移成功！")
    else:
        secho("✅ 'messages.updated_at' 已存在，跳过。")


def _migrate_users_password_changed_at(cursor: sqlite3.Cursor, conn: sqlite3.Connection, echo: EchoFn, secho: SechoFn) -> None:
    cursor.execute("PRAGMA table_info(users)")
    columns = [col[1] for col in cursor.fetchall()]

    if "password_changed_at" not in columns:
        echo("🔧 开始迁移：为 'users' 表添加 'password_changed_at' 字段...")
        cursor.execute("ALTER TABLE users ADD COLUMN password_changed_at TIMESTAMP")
        conn.commit()
        secho("✅ users.password_changed_at 迁移成功！")
    else:
        secho("✅ 'users.password_changed_at' 已存在，跳过。")


def _migrate_messages_status(cursor: sqlite3.Cursor, conn: sqlite3.Connection, echo: EchoFn, secho: SechoFn) -> None:
    cursor.execute("PRAGMA table_info(messages)")
    columns = [col[1] for col in cursor.fetchall()]

    if "status" not in columns:
        echo("🔧 开始迁移：为 'messages' 表添加 'status' 字段...")
        cursor.execute("ALTER TABLE messages ADD COLUMN status TEXT")
        cursor.execute("UPDATE messages SET status = 'completed' WHERE status IS NULL OR status = ''")

    cursor.execute("UPDATE messages SET status = lower(status) WHERE status IS NOT NULL")
    conn.commit()

    if "status" not in columns:
        secho("✅ messages.status 迁移成功！")
    else:
        secho("✅ 'messages.status' 已存在，跳过。")


def _migrate_assessment_templates_track(cursor: sqlite3.Cursor, conn: sqlite3.Connection, echo: EchoFn, secho: SechoFn) -> None:
    cursor.execute("PRAGMA table_info(assessment_templates)")
    columns = [col[1] for col in cursor.fetchall()]

    if "track" not in columns:
        echo("🔧 开始迁移：为 'assessment_templates' 表添加 'track' 字段...")
        cursor.execute("ALTER TABLE assessment_templates ADD COLUMN track TEXT")

    cursor.execute("UPDATE assessment_templates SET track = 'standard' WHERE track IS NULL OR track = ''")
    cursor.execute(
        """
        UPDATE assessment_templates
        SET track = 'quick'
        WHERE name IN ('PHQ-2 抑郁快速筛查', 'GAD-2 焦虑快速筛查')
        """
    )
    conn.commit()

    if "track" not in columns:
        secho("✅ assessment_templates.track 迁移成功！")
    else:
        secho("✅ 'assessment_templates.track' 已存在，跳过。")
