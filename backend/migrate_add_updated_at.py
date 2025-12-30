"""
数据库迁移脚本：为 messages 表添加 updated_at 字段
"""
import sqlite3
import os
from pathlib import Path

# 数据库路径
db_path = Path(__file__).parent / "mental_health.db"

if not db_path.exists():
    print(f"❌ 数据库文件不存在: {db_path}")
    print("请先运行 init_db.py 创建数据库")
    exit(1)

print(f"📂 数据库路径: {db_path}")

# 连接数据库
conn = sqlite3.connect(str(db_path))
cursor = conn.cursor()

try:
    # 检查 updated_at 字段是否已存在
    cursor.execute("PRAGMA table_info(messages)")
    columns = cursor.fetchall()
    column_names = [col[1] for col in columns]
    
    print(f"📋 当前 messages 表字段: {column_names}")
    
    if 'updated_at' in column_names:
        print("✅ updated_at 字段已存在，无需迁移")
    else:
        print("🔧 开始迁移：添加 updated_at 字段...")
        
        # 添加 updated_at 字段
        cursor.execute("""
            ALTER TABLE messages 
            ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
        """)
        
        # 为现有记录设置 updated_at 值为 created_at
        cursor.execute("""
            UPDATE messages 
            SET updated_at = created_at 
            WHERE updated_at IS NULL
        """)
        
        conn.commit()
        print("✅ 迁移成功！updated_at 字段已添加到 messages 表")
        
        # 验证迁移
        cursor.execute("PRAGMA table_info(messages)")
        columns = cursor.fetchall()
        column_names = [col[1] for col in columns]
        print(f"📋 迁移后 messages 表字段: {column_names}")

except sqlite3.Error as e:
    print(f"❌ 迁移失败: {e}")
    conn.rollback()
    exit(1)

finally:
    cursor.close()
    conn.close()

print("\n🎉 数据库迁移完成！请重启后端服务。")
