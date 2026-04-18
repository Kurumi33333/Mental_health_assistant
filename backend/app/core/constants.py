"""
业务常量定义

集中管理项目中使用的业务常量，避免魔法数字散落在各处。
配置项（可通过环境变量覆盖的值）请放在 core/config.py 中。
"""

# ============ 分页默认值 ============
DEFAULT_PAGE_LIMIT = 100
MAX_CONVERSATIONS_PER_USER = 1000
MAX_MESSAGES_PER_CONVERSATION = 10000

# ============ 聊天相关 ============
MAX_TITLE_LENGTH = 20
MAX_MESSAGE_LENGTH = 4000

# ============ 用户相关 ============
MIN_PASSWORD_LENGTH = 8
MAX_NAME_LENGTH = 100
USER_ROLE_STUDENT = "student"
USER_ROLE_TEACHER = "teacher"
USER_ROLE_ADMIN = "admin"
USER_ROLES = (USER_ROLE_STUDENT, USER_ROLE_TEACHER, USER_ROLE_ADMIN)
ACCOUNT_STATUS_ACTIVE = "active"
ACCOUNT_STATUS_DISABLED = "disabled"
ACCOUNT_STATUS_PENDING = "pending"

# ============ 错误消息 ============
ERR_CONVERSATION_NOT_FOUND = "会话不存在或无权访问"
ERR_EMAIL_OR_PASSWORD_WRONG = "邮箱或密码错误"
ERR_ACCOUNT_DISABLED = "账户已被禁用"
