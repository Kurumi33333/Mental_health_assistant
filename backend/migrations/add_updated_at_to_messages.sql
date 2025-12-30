-- 为 messages 表添加 updated_at 字段
-- 执行日期: 2025-12-29

ALTER TABLE messages 
ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE 
DEFAULT CURRENT_TIMESTAMP 
ON UPDATE CURRENT_TIMESTAMP 
NOT NULL;

-- 为现有记录设置 updated_at 值为 created_at
UPDATE messages 
SET updated_at = created_at 
WHERE updated_at IS NULL;

-- 添加注释
COMMENT ON COLUMN messages.updated_at IS '消息更新时间';
