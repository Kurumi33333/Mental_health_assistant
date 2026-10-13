"""SQLite migration helpers for manage.py."""

from __future__ import annotations

import sqlite3
import json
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
        _migrate_users_rbac_fields(cursor, conn, echo, secho)
        _migrate_teacher_class_scopes(cursor, conn, echo, secho)
        _migrate_authorization_audit_logs(cursor, conn, echo, secho)
        _migrate_mood_checkins(cursor, conn, echo, secho)
        _migrate_assessment_results_severity(cursor, conn, echo, secho)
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


def _migrate_users_rbac_fields(cursor: sqlite3.Cursor, conn: sqlite3.Connection, echo: EchoFn, secho: SechoFn) -> None:
    cursor.execute("PRAGMA table_info(users)")
    columns = [col[1] for col in cursor.fetchall()]

    added_columns: list[str] = []
    if "role" not in columns:
        cursor.execute("ALTER TABLE users ADD COLUMN role TEXT")
        added_columns.append("role")
    if "department" not in columns:
        cursor.execute("ALTER TABLE users ADD COLUMN department TEXT")
        added_columns.append("department")
    if "grade" not in columns:
        cursor.execute("ALTER TABLE users ADD COLUMN grade TEXT")
        added_columns.append("grade")
    if "class_name" not in columns:
        cursor.execute("ALTER TABLE users ADD COLUMN class_name TEXT")
        added_columns.append("class_name")
    if "account_status" not in columns:
        cursor.execute("ALTER TABLE users ADD COLUMN account_status TEXT")
        added_columns.append("account_status")
    if "status_changed_at" not in columns:
        cursor.execute("ALTER TABLE users ADD COLUMN status_changed_at TIMESTAMP")
        added_columns.append("status_changed_at")
    if "status_reason" not in columns:
        cursor.execute("ALTER TABLE users ADD COLUMN status_reason TEXT")
        added_columns.append("status_reason")
    if "must_reset_password" not in columns:
        cursor.execute("ALTER TABLE users ADD COLUMN must_reset_password INTEGER")
        added_columns.append("must_reset_password")
    if "last_login_at" not in columns:
        cursor.execute("ALTER TABLE users ADD COLUMN last_login_at TIMESTAMP")
        added_columns.append("last_login_at")

    if "role" in added_columns or "role" in columns:
        cursor.execute("UPDATE users SET role = 'student' WHERE role IS NULL OR role = ''")
    if "account_status" in added_columns or "account_status" in columns:
        cursor.execute("UPDATE users SET account_status = 'active' WHERE account_status IS NULL OR account_status = ''")
    if "must_reset_password" in added_columns or "must_reset_password" in columns:
        cursor.execute("UPDATE users SET must_reset_password = 0 WHERE must_reset_password IS NULL")

    conn.commit()
    if added_columns:
        secho(f"✅ users RBAC 字段迁移成功：{', '.join(added_columns)}")
    else:
        secho("✅ users RBAC 字段已存在，跳过。")


def _migrate_teacher_class_scopes(cursor: sqlite3.Cursor, conn: sqlite3.Connection, echo: EchoFn, secho: SechoFn) -> None:
    cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='teacher_class_scopes'")
    exists = cursor.fetchone() is not None
    if exists:
        secho("✅ teacher_class_scopes 已存在，跳过。")
        return

    echo("🔧 开始迁移：创建 teacher_class_scopes 表...")
    cursor.execute(
        """
        CREATE TABLE teacher_class_scopes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            teacher_id INTEGER NOT NULL,
            department TEXT,
            grade TEXT,
            class_name TEXT,
            is_active INTEGER NOT NULL DEFAULT 1,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
            updated_at TIMESTAMP,
            FOREIGN KEY (teacher_id) REFERENCES users(id) ON DELETE CASCADE
        )
        """
    )
    cursor.execute(
        """
        CREATE UNIQUE INDEX ix_teacher_scope_unique
        ON teacher_class_scopes (teacher_id, department, grade, class_name)
        """
    )
    conn.commit()
    secho("✅ teacher_class_scopes 迁移成功！")


def _migrate_authorization_audit_logs(cursor: sqlite3.Cursor, conn: sqlite3.Connection, echo: EchoFn, secho: SechoFn) -> None:
    cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='authorization_audit_logs'")
    exists = cursor.fetchone() is not None
    if exists:
        secho("✅ authorization_audit_logs 已存在，跳过。")
        return

    echo("🔧 开始迁移：创建 authorization_audit_logs 表...")
    cursor.execute(
        """
        CREATE TABLE authorization_audit_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            actor_user_id INTEGER,
            target_user_id INTEGER,
            action TEXT NOT NULL,
            reason TEXT,
            before_state TEXT,
            after_state TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
            FOREIGN KEY (actor_user_id) REFERENCES users(id) ON DELETE SET NULL,
            FOREIGN KEY (target_user_id) REFERENCES users(id) ON DELETE SET NULL
        )
        """
    )
    cursor.execute("CREATE INDEX ix_authorization_audit_logs_actor_user_id ON authorization_audit_logs (actor_user_id)")
    cursor.execute("CREATE INDEX ix_authorization_audit_logs_target_user_id ON authorization_audit_logs (target_user_id)")
    conn.commit()
    secho("✅ authorization_audit_logs 迁移成功！")


def _migrate_mood_checkins(cursor: sqlite3.Cursor, conn: sqlite3.Connection, echo: EchoFn, secho: SechoFn) -> None:
    cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='mood_checkins'")
    exists = cursor.fetchone() is not None
    if exists:
        cursor.execute("PRAGMA table_info(mood_checkins)")
        columns = [col[1] for col in cursor.fetchall()]

        if "stress_score" not in columns:
            echo("🔧 开始迁移：为 'mood_checkins' 表添加 'stress_score' 字段...")
            cursor.execute("ALTER TABLE mood_checkins ADD COLUMN stress_score INTEGER")
            conn.commit()
            secho("✅ mood_checkins.stress_score 迁移成功！")
        else:
            secho("✅ 'mood_checkins.stress_score' 已存在，跳过。")

        return

    echo("🔧 开始迁移：创建 mood_checkins 表...")
    cursor.execute(
        """
        CREATE TABLE mood_checkins (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            checkin_date TEXT NOT NULL,
            mood_score INTEGER NOT NULL,
            energy_score INTEGER,
            stress_score INTEGER,
            note TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
        """
    )
    cursor.execute(
        """
        CREATE UNIQUE INDEX uq_mood_checkins_user_date
        ON mood_checkins (user_id, checkin_date)
        """
    )
    cursor.execute(
        """
        CREATE INDEX ix_mood_checkins_user_date_desc
        ON mood_checkins (user_id, checkin_date DESC)
        """
    )
    conn.commit()
    secho("✅ mood_checkins 迁移成功！")


def _migrate_assessment_results_severity(
    cursor: sqlite3.Cursor, conn: sqlite3.Connection, echo: EchoFn, secho: SechoFn
) -> None:
    """为 assessment_results 增加归一化严重度字段，并回填历史数据。

    背景：`result_level` 存的是**各量表自定义的中文文案**（「轻度抑郁」「低风险」
    「无明显失眠」「幸福感较低」…），是个**开放集合**；而配色 / 风险分档需要的是
    **闭集枚举**（minimal / mild / moderate / moderately_severe / severe）。
    拿中文文案反查枚举必然落空 —— 于是历史上等级配色全部走了兜底（所有徽章同一个中性色），
    教师端 `risk_bucket_from_level` 也全部落到 unknown。这里把枚举单独存一列。
    """
    cursor.execute("PRAGMA table_info(assessment_results)")
    columns = [col[1] for col in cursor.fetchall()]

    if "severity" not in columns:
        echo("🔧 开始迁移：为 'assessment_results' 表添加 'severity' 字段...")
        cursor.execute("ALTER TABLE assessment_results ADD COLUMN severity VARCHAR(32)")
    else:
        secho("✅ 'assessment_results.severity' 已存在，跳过建列。")

    # 回填：按各模板的 scoring_rules.levels 反查。**幂等** —— 只补 severity 仍为空的行，
    # 所以重复执行安全，也能在补了兜底规则后自动修复上次没填上的历史行。
    cursor.execute("SELECT id, scoring_rules FROM assessment_templates")
    rules_by_template: dict[int, list[dict]] = {}
    label_index: dict[str, str] = {}
    for template_id, raw_rules in cursor.fetchall():
        if not raw_rules:
            continue
        try:
            parsed = json.loads(raw_rules)
        except (TypeError, ValueError):
            continue
        levels = parsed.get("levels") if isinstance(parsed, dict) else None
        if not isinstance(levels, list):
            continue
        rules_by_template[template_id] = levels
        # 全量表共享的「文案 → 枚举」索引，用于兜底：历史脏数据的 template_id 可能
        # 与文案对不上（例如 template_id 指向 PHQ-2 却存着 PHQ-9 的「重度抑郁」），
        # 此时区间匹配必然落空，但文案本身仍能表达严重度。
        for level_info in levels:
            label = level_info.get("level")
            severity_code = level_info.get("severity")
            if label and severity_code:
                label_index.setdefault(label, severity_code)

    cursor.execute(
        "SELECT id, template_id, total_score, result_level FROM assessment_results "
        "WHERE severity IS NULL"
    )
    pending: list[tuple[str, int]] = []
    for result_id, template_id, total_score, result_level in cursor.fetchall():
        levels = rules_by_template.get(template_id) or []
        severity = None

        # ① 用 total_score 命中区间（与 AssessmentService._determine_level 同口径）
        if isinstance(total_score, int):
            for level_info in levels:
                rng = level_info.get("range") or []
                if len(rng) == 2 and rng[0] <= total_score <= rng[1]:
                    severity = level_info.get("severity")
                    break

        # ② 本量表内按 level 文案精确匹配
        if not severity and result_level:
            for level_info in levels:
                if level_info.get("level") == result_level:
                    severity = level_info.get("severity")
                    break

        # ③ 兜底：跨量表按文案匹配（修 template_id 与文案对不上的脏数据）
        if not severity and result_level:
            severity = label_index.get(result_level)

        if severity:
            pending.append((str(severity), result_id))

    if pending:
        cursor.executemany(
            "UPDATE assessment_results SET severity = ? WHERE id = ?", pending
        )

    conn.commit()
    secho(f"✅ assessment_results.severity 迁移成功！（本次回填 {len(pending)} 条）")
