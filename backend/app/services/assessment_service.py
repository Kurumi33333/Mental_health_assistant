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
from app.services.crud_instances import template_crud, question_crud, result_crud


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
        return template_crud.get_or_404(
            db, id=template_id,
            detail=f"量表 ID {template_id} 不存在"
        )
    
    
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
        questions = question_crud.get_multi(
            db,
            filters={'template_id': data.template_id},
            order_by=AssessmentQuestion.question_number
        )
        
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
        result_data = {
            'answers': json.dumps(answers_detail, ensure_ascii=False),
            'total_score': total_score,
            'result_level': result_level,
            'interpretation': interpretation
        }
        
        result = result_crud.create_with_user(
            db, obj_in=result_data, user_id=user.id, template_id=data.template_id
        )
        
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
        filters = {}
        if template_id:
            filters['template_id'] = template_id
        
        results = result_crud.get_multi_by_user(
            db,
            user_id=user.id,
            filters=filters,
            order_by=AssessmentResult.completed_at.desc(),
            limit=limit,
            offset=offset
        )
        
        # 批量获取模板信息
        template_ids = list(set(r.template_id for r in results))
        templates_dict = {}
        if template_ids:
            templates = template_crud.get_multi(
                db, filters={'id': template_ids}
            )
            templates_dict = {t.id: t for t in templates}
        
        # 构建返回数据
        history_list = []
        for result in results:
            template = templates_dict.get(result.template_id)
            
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
        # 获取结果（自动验证权限）
        result = result_crud.get_by_user_or_404(
            db, id=result_id, user_id=user.id,
            detail="测评结果不存在或无权访问"
        )
        
        # 获取量表信息
        template = template_crud.get(db, id=result.template_id)
        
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
            category=template.category if template else None,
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
        # 获取所有测评结果
        results = result_crud.get_multi_by_user(db, user_id=user.id)
        total_assessments = len(results)
        
        # 批量获取模板信息
        template_ids = list(set(r.template_id for r in results))
        templates_dict = {}
        if template_ids:
            templates = template_crud.get_multi(
                db, filters={'id': template_ids}
            )
            templates_dict = {t.id: t for t in templates}
        
        # 按分类统计
        by_category = {}
        for result in results:
            template = templates_dict.get(result.template_id)
            if template and template.category:
                by_category[template.category] = by_category.get(template.category, 0) + 1
        
        # 最近3次测评
        latest_results = result_crud.get_multi_by_user(
            db,
            user_id=user.id,
            order_by=AssessmentResult.completed_at.desc(),
            limit=3
        )
        
        latest_list = []
        for result in latest_results:
            template = templates_dict.get(result.template_id)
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
    
    
    @staticmethod
    def get_analytics_data(
        db: Session,
        user: User,
        days: int = 0,
        category: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        获取数据分析统计
        
        Args:
            db: 数据库会话
            user: 当前用户
            days: 时间范围（天数，0表示全部）
            category: 分类筛选
            
        Returns:
            分析数据字典
        """
        from datetime import datetime, timedelta
        from sqlalchemy import func
        from collections import Counter
        
        # 构建筛选条件
        filters = {}
        
        # 时间范围筛选（使用 aware datetime，兼容 PostgreSQL timezone 字段）
        if days > 0:
            from datetime import timezone
            start_date = datetime.now(timezone.utc) - timedelta(days=days)
            filters['completed_at__gte'] = start_date
        
        # 类别筛选
        if category:
            templates = template_crud.get_multi(
                db, filters={'category': category}
            )
            template_ids = [t.id for t in templates]
            if template_ids:
                filters['template_id__in'] = template_ids
            else:
                # 如果没有匹配的模板，直接返回空结果
                filters['template_id'] = -1
        
        # 获取结果
        results = result_crud.get_multi_by_user(
            db,
            user_id=user.id,
            filters=filters,
            order_by=AssessmentResult.completed_at.desc()
        )
        
        # ============ 统计概览 ============
        total_count = len(results)
        
        if total_count == 0:
            return {
                "overview": {
                    "total_count": 0,
                    "average_score": 0,
                    "latest_score": None,
                    "latest_date": None,
                    "frequency_per_week": 0
                },
                "trend_data": [],
                "level_distribution": [],
                "category_comparison": []
            }
        
        # 平均分
        average_score = sum(r.total_score for r in results) / total_count
        
        # 最近一次
        latest_result = results[0]
        latest_score = latest_result.total_score
        latest_date = latest_result.completed_at
        
        # 计算频率（每周）
        if total_count > 1:
            first_date = results[-1].completed_at
            date_diff = (datetime.now() - first_date).days
            weeks = max(date_diff / 7, 1)
            frequency_per_week = total_count / weeks
        else:
            frequency_per_week = 0
        
        overview = {
            "total_count": total_count,
            "average_score": round(average_score, 1),
            "latest_score": latest_score,
            "latest_date": latest_date,
            "frequency_per_week": round(frequency_per_week, 1)
        }
        
        # 批量获取模板信息
        template_ids = list(set(r.template_id for r in results))
        templates_dict = {}
        if template_ids:
            templates = template_crud.get_multi(
                db, filters={'id': template_ids}
            )
            templates_dict = {t.id: t for t in templates}
        
        # ============ 趋势数据 ============
        trend_data = []
        for result in results:
            template = templates_dict.get(result.template_id)
            
            trend_data.append({
                "date": result.completed_at.strftime("%Y-%m-%d"),
                "score": result.total_score,
                "level": result.result_level,
                "template_name": template.name if template else "未知",
                "category": template.category if template else None
            })
        
        # 按日期正序（用于图表显示）
        trend_data.reverse()
        
        # ============ 等级分布 ============
        level_counter = Counter(r.result_level for r in results if r.result_level)
        level_distribution = []
        
        for level, count in level_counter.items():
            percentage = (count / total_count) * 100
            level_distribution.append({
                "level": level,
                "count": count,
                "percentage": round(percentage, 1)
            })
        
        # 按数量排序
        level_distribution.sort(key=lambda x: x["count"], reverse=True)
        
        # ============ 类别对比 ============
        category_stats = {}
        
        for result in results:
            template = templates_dict.get(result.template_id)
            
            if not template or not template.category:
                continue
            
            cat = template.category
            if cat not in category_stats:
                category_stats[cat] = {
                    "category": cat,
                    "template_name": template.name,
                    "scores": [],
                    "count": 0,
                    "latest_score": None
                }
            
            category_stats[cat]["scores"].append(result.total_score)
            category_stats[cat]["count"] += 1
            
            # 更新最近得分
            if category_stats[cat]["latest_score"] is None:
                category_stats[cat]["latest_score"] = result.total_score
        
        # 计算平均分
        category_comparison = []
        for cat_data in category_stats.values():
            avg_score = sum(cat_data["scores"]) / len(cat_data["scores"])
            category_comparison.append({
                "category": cat_data["category"],
                "template_name": cat_data["template_name"],
                "average_score": round(avg_score, 1),
                "count": cat_data["count"],
                "latest_score": cat_data["latest_score"]
            })
        
        # 按平均分排序
        category_comparison.sort(key=lambda x: x["average_score"], reverse=True)
        
        return {
            "overview": overview,
            "trend_data": trend_data,
            "level_distribution": level_distribution,
            "category_comparison": category_comparison
        }
