"""
CRUD实例定义
使用通用CRUD基类创建各个模型的CRUD操作实例
"""
from app.services.base_crud import CRUDBase
from app.models.user import User
from app.models.conversation import Conversation
from app.models.message import Message
from app.models.assessment import AssessmentTemplate, AssessmentQuestion, AssessmentResult
from app.schemas.auth import UserRegister
from app.schemas.chat import ConversationCreate, ConversationUpdate
from app.schemas.assessment import AssessmentSubmit
from app.schemas.crud_schemas import UserUpdate, AssessmentResultUpdate


# 用户CRUD
user_crud = CRUDBase[User, UserRegister, UserUpdate](User)

# 会话CRUD
conversation_crud = CRUDBase[Conversation, ConversationCreate, ConversationUpdate](Conversation)

# 消息CRUD（没有Update schema，使用dict）
message_crud = CRUDBase[Message, dict, dict](Message)

# 评估模板CRUD
template_crud = CRUDBase[AssessmentTemplate, dict, dict](AssessmentTemplate)

# 评估问题CRUD
question_crud = CRUDBase[AssessmentQuestion, dict, dict](AssessmentQuestion)

# 评估结果CRUD
result_crud = CRUDBase[AssessmentResult, AssessmentSubmit, AssessmentResultUpdate](AssessmentResult)


"""
使用示例：

在 chat_service.py 中：
    from app.services.crud_instances import conversation_crud, message_crud
    
    # 原来的代码：
    conversation = db.query(Conversation).filter(
        Conversation.id == conversation_id,
        Conversation.user_id == user.id
    ).first()
    if not conversation:
        raise HTTPException(status_code=404, detail="会话不存在")
    
    # 现在只需要一行：
    conversation = conversation_crud.get_by_user_or_404(
        db, id=conversation_id, user_id=user.id
    )

在 assessment_service.py 中：
    from app.services.crud_instances import result_crud, template_crud
    
    # 获取用户的评估历史
    results = result_crud.get_multi_by_user(
        db, 
        user_id=user.id,
        order_by=AssessmentResult.created_at.desc()
    )
    
    # 删除评估结果（带权限检查）
    result_crud.delete_by_user(db, id=result_id, user_id=user.id)
"""
