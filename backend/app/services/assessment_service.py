"""
心理评估量表服务
处理量表相关的业务逻辑：获取量表、提交测评、计算分数、获取结果等
"""
import json
from typing import List, Optional, Dict, Any
from sqlalchemy.orm import Session
from fastapi import HTTPException, status

from app.models.assessment import AssessmentTemplate, AssessmentQuestion, AssessmentResult
from app.models.user import User
from app.schemas.assessment import (
    AssessmentSubmit,
    AssessmentResultOut,
    AssessmentResultDetail,
    AssessmentHistoryOut
)
from app.services.repository import get_by_id, create, update, delete


class AssessmentService:
    """量表服务类"""
    
    @staticmethod
    def get_templates(
        db: Session, 
        category: Optional[str] = None, 
        is_active: bool = True
    ) -> List[AssessmentTemplate]:
        """
        获取量表列表
        
        Args:
            db: 数据库会话
            category: 分类筛选（可选）
            is_active: 是否只显示启用的量表
            
        Returns:
            量表列表
        """
        query = db.query(AssessmentTemplate)
        
        if is_active:
            query = query.filter(AssessmentTemplate.is_active == True)
            
        if category:
            query = query.filter(AssessmentTemplate.category == category)
            
        templates = query.order_by(AssessmentTemplate.created_at.desc()).all()
        return templates
    
    
    @staticmethod
    def get_template_detail(db: Session, template_id: int) -> AssessmentTemplate:
        """
        获取量表详情（含题目）
        
        Args:
            db: 数据库会话
            template_id: 量表ID
            
        Returns:
            量表详情对象
            
        Raises:
            HTTPException: 量表不存在
        """
        template = get_by_id(db, AssessmentTemplate, template_id)
        
        if not template:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"量表 ID {template_id} 不存在"
            )
            
        return template
    
    
    @staticmethod
    def submit_assessment(
        db: Session, 
        user: User, 
        data: AssessmentSubmit
    ) -> AssessmentResultOut:
        """
        提交测评并计算结果
        
        Args:
            db: 数据库会话
            user: 当前用户
            data: 提交的测评数据
            
        Returns:
            测评结果
            
        Raises:
            HTTPException: 验证失败或数据错误
        """
        # 1. 验证量表是否存在
        template = AssessmentService.get_template_detail(db, data.template_id)
        
        # 2. 获取所有题目
        questions = db.query(AssessmentQuestion).filter(
            AssessmentQuestion.template_id == data.template_id
        ).order_by(AssessmentQuestion.question_number).all()
        
        if not questions:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="该量表没有题目"
            )
        
        # 3. 验证答案数量
        if len(data.answers) != len(questions):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"答案数量不匹配：期望 {len(questions)} 个，实际收到 {len(data.answers)} 个"
            )
        
        # 4. 验证每个答案
        question_ids = {q.id for q in questions}
        answer_dict = {}
        
        for answer in data.answers:
            # 验证 question_id 是否有效
            if answer.question_id not in question_ids:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"无效的题目ID: {answer.question_id}"
                )
            
            # 验证 answer_value 是否在有效范围内（0-3）
            if not (0 <= answer.answer_value <= 3):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"无效的答案值: {answer.answer_value}，有效范围是 0-3"
                )
            
            answer_dict[answer.question_id] = answer.answer_value
        
        # 5. 计算总分
        total_score = sum(answer.answer_value for answer in data.answers)
        
        # 6. 解析评分规则并确定等级
        scoring_rules = json.loads(template.scoring_rules) if template.scoring_rules else {}
        interpretation_rules = json.loads(template.interpretation_rules) if template.interpretation_rules else {}
        
        result_level, severity = AssessmentService._determine_level(total_score, scoring_rules)
        
        # 7. 获取结果解释和建议
        interpretation_data = AssessmentService._get_interpretation(severity, interpretation_rules)
        interpretation = interpretation_data.get("description", "")
        recommendations = interpretation_data.get("recommendations", [])
        
        # 8. 准备答案详情（用于存储）
        answers_detail = []
        for question in questions:
            answer_value = answer_dict.get(question.id, 0)
            options = json.loads(question.options)
            answer_label = next((opt["label"] for opt in options if opt["value"] == answer_value), "")
            
            answers_detail.append({
                "question_id": question.id,
                "question_number": question.question_number,
                "question_text": question.question_text,
                "answer_value": answer_value,
                "answer_label": answer_label
            })
        
        # 9. 保存结果到数据库
        result = AssessmentResult(
            user_id=user.id,
            template_id=data.template_id,
            answers=json.dumps(answers_detail, ensure_ascii=False),
            total_score=total_score,
            result_level=result_level,
            interpretation=interpretation
        )
        
        create(db, result)
        
        # 10. 返回结果
        return AssessmentResultOut(
            id=result.id,
            user_id=result.user_id,
            template_id=result.template_id,
            template_name=template.name,
            total_score=result.total_score,
            result_level=result.result_level,
            interpretation=result.interpretation,
            recommendations=recommendations,
            completed_at=result.completed_at
        )
    
    
    @staticmethod
    def _determine_level(score: int, scoring_rules: Dict[str, Any]) -> tuple:
        """
        根据分数确定等级
        
        Args:
            score: 总分
            scoring_rules: 评分规则
            
        Returns:
            (等级名称, 严重程度代码)
        """
        levels = scoring_rules.get("levels", [])
        
        for level_info in levels:
            range_min, range_max = level_info.get("range", [0, 0])
            if range_min <= score <= range_max:
                return level_info.get("level", "未知"), level_info.get("severity", "unknown")
        
        return "未知", "unknown"
    
    
    @staticmethod
    def _get_interpretation(severity: str, interpretation_rules: Dict[str, Any]) -> Dict[str, Any]:
        """
        获取结果解释和建议
        
        Args:
            severity: 严重程度代码
            interpretation_rules: 解释规则
            
        Returns:
            包含描述和建议的字典
        """
        return interpretation_rules.get(severity, {
            "description": "测评完成，请参考专业医生建议。",
            "recommendations": []
        })
    
    
    @staticmethod
    def get_user_results(
        db: Session, 
        user: User, 
        template_id: Optional[int] = None,
        limit: int = 10,
        offset: int = 0
    ) -> List[AssessmentHistoryOut]:
        """
        获取用户测评历史
        
        Args:
            db: 数据库会话
            user: 当前用户
            template_id: 按量表ID筛选（可选）
            limit: 返回数量
            offset: 分页偏移
            
        Returns:
            测评历史列表
        """
        query = db.query(AssessmentResult).filter(
            AssessmentResult.user_id == user.id
        )
        
        if template_id:
            query = query.filter(AssessmentResult.template_id == template_id)
        
        results = query.order_by(
            AssessmentResult.completed_at.desc()
        ).limit(limit).offset(offset).all()
        
        # 构建返回数据
        history_list = []
        for result in results:
            template = db.query(AssessmentTemplate).filter(
                AssessmentTemplate.id == result.template_id
            ).first()
            
            history_list.append(AssessmentHistoryOut(
                id=result.id,
                template_id=result.template_id,
                template_name=template.name if template else "未知量表",
                category=template.category if template else None,
                total_score=result.total_score,
                result_level=result.result_level,
                completed_at=result.completed_at
            ))
        
        return history_list
    
    
    @staticmethod
    def get_result_detail(
        db: Session, 
        user: User, 
        result_id: int
    ) -> AssessmentResultDetail:
        """
        获取单次测评详情
        
        Args:
            db: 数据库会话
            user: 当前用户
            result_id: 测评结果ID
            
        Returns:
            测评详情
            
        Raises:
            HTTPException: 结果不存在或无权访问
        """
        result = db.query(AssessmentResult).filter(
            AssessmentResult.id == result_id
        ).first()
        
        if not result:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="测评结果不存在"
            )
        
        # 验证权限：只能查看自己的测评结果
        if result.user_id != user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="无权查看他人的测评结果"
            )
        
        # 获取量表信息
        template = db.query(AssessmentTemplate).filter(
            AssessmentTemplate.id == result.template_id
        ).first()
        
        # 解析答案详情
        answers_detail = json.loads(result.answers) if result.answers else []
        
        # 获取建议
        interpretation_rules = json.loads(template.interpretation_rules) if template and template.interpretation_rules else {}
        scoring_rules = json.loads(template.scoring_rules) if template and template.scoring_rules else {}
        _, severity = AssessmentService._determine_level(result.total_score, scoring_rules)
        interpretation_data = AssessmentService._get_interpretation(severity, interpretation_rules)
        recommendations = interpretation_data.get("recommendations", [])
        
        return AssessmentResultDetail(
            id=result.id,
            user_id=result.user_id,
            template_id=result.template_id,
            template_name=template.name if template else "未知量表",
            total_score=result.total_score,
            result_level=result.result_level,
            interpretation=result.interpretation,
            recommendations=recommendations,
            completed_at=result.completed_at,
            answers=answers_detail
        )
    
    
    @staticmethod
    def get_user_statistics(db: Session, user: User) -> Dict[str, Any]:
        """
        获取用户测评统计
        
        Args:
            db: 数据库会话
            user: 当前用户
            
        Returns:
            统计数据
        """
        # 总测评次数
        total_assessments = db.query(AssessmentResult).filter(
            AssessmentResult.user_id == user.id
        ).count()
        
        # 按分类统计
        results = db.query(AssessmentResult).filter(
            AssessmentResult.user_id == user.id
        ).all()
        
        by_category = {}
        for result in results:
            template = db.query(AssessmentTemplate).filter(
                AssessmentTemplate.id == result.template_id
            ).first()
            if template and template.category:
                by_category[template.category] = by_category.get(template.category, 0) + 1
        
        # 最近3次测评
        latest_results = db.query(AssessmentResult).filter(
            AssessmentResult.user_id == user.id
        ).order_by(AssessmentResult.completed_at.desc()).limit(3).all()
        
        latest_list = []
        for result in latest_results:
            template = db.query(AssessmentTemplate).filter(
                AssessmentTemplate.id == result.template_id
            ).first()
            latest_list.append({
                "template_name": template.name if template else "未知量表",
                "total_score": result.total_score,
                "result_level": result.result_level,
                "completed_at": result.completed_at.isoformat()
            })
        
        return {
            "total_assessments": total_assessments,
            "by_category": by_category,
            "latest_results": latest_list
        }
