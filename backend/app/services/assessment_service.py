"""
心理评估量表服务
处理量表相关的业务逻辑：获取量表、提交测评、计算分数、获取结果等
"""
import json
from typing import Any
from sqlalchemy.orm import Session

from app.models.assessment import AssessmentTemplate, AssessmentQuestion, AssessmentResult
from app.models.user import User
from app.schemas.assessment import (
    AssessmentSubmit,
    AssessmentResultResponse,
    AssessmentResultDetail,
    AssessmentHistoryResponse,
    AssessmentTemplateDetailResponse,
    AssessmentQuestionResponse,
)
from app.core.exceptions import NotFoundError, DomainValidationError
from app.repositories.instances import template_crud, question_crud, result_crud
from app.services.privacy_compliance_service import (
    apply_retention_cleanup_if_enabled,
    build_assessment_cutoff,
    get_analytics_retention_days,
)


class AssessmentService:
    """量表服务类"""

    _UNIFIED_TRACK_WEIGHT: dict[str, float] = {
        "standard": 1.0,
        "quick": 0.6,
    }
    _UNIFIED_CATEGORY_MAX_SCORE: dict[str, int] = {
        "depression": 27,
        "anxiety": 21,
        "stress": 40,
        "sleep": 28,
        "wellbeing": 25,
    }
    
    @staticmethod
    def get_templates(
        db: Session, 
        category: str | None = None, 
        track: str | None = None,
        is_active: bool = True
    ) -> list[AssessmentTemplate]:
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

        if track:
            query = query.filter(AssessmentTemplate.track == track)
            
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
    def get_template_detail_out(db: Session, template_id: int) -> AssessmentTemplateDetailResponse:
        """
        获取量表详情并返回已序列化的 Schema 对象（含题目 + 解析 JSON 字段）

        JSON 解析逻辑集中在 Service 层，API 层只负责路由和返回。

        Args:
            db: 数据库会话
            template_id: 量表 ID

        Returns:
            AssessmentTemplateDetailResponse - 已解析的量表详情

        Raises:
            NotFoundError: 量表不存在
        """
        template = AssessmentService.get_template_detail(db, template_id)

        questions_out = []
        for question in template.questions:
            questions_out.append(AssessmentQuestionResponse(
                id=question.id,
                template_id=question.template_id,
                question_number=question.question_number,
                question_text=question.question_text,
                options=question.parsed_options,
                created_at=question.created_at,
            ))

        return AssessmentTemplateDetailResponse(
            id=template.id,
            name=template.name,
            description=template.description,
            category=template.category,
            track=template.track,
            total_questions=template.total_questions,
            is_active=template.is_active,
            created_at=template.created_at,
            questions=questions_out,
            scoring_rules=template.parsed_scoring_rules or None,
            interpretation_rules=template.parsed_interpretation_rules or None,
        )
    
    
    @staticmethod
    def submit_assessment(
        db: Session, 
        user: User, 
        data: AssessmentSubmit
    ) -> AssessmentResultResponse:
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
            raise NotFoundError("该量表没有题目")
        
        # 3. 验证答案数量
        if len(data.answers) != len(questions):
            raise DomainValidationError(
                f"答案数量不匹配：期望 {len(questions)} 个，实际收到 {len(data.answers)} 个"
            )
        
        # 4. 验证每个答案
        question_ids = {q.id for q in questions}
        # 构建题目 ID 到有效选项分値的映射（动态推断，替代硬编码 0-3）
        question_valid_values: dict[int, set] = {}
        for q in questions:
            question_valid_values[q.id] = {opt["value"] for opt in q.parsed_options}
        answer_dict = {}
        
        for answer in data.answers:
            # 验证 question_id 是否有效
            if answer.question_id not in question_ids:
                raise DomainValidationError(f"无效的题目 ID: {answer.question_id}")
            
            # 验证 answer_value 是否在该题目的有效选项中（动态验证）
            valid_values = question_valid_values.get(answer.question_id, set())
            if valid_values and answer.answer_value not in valid_values:
                raise DomainValidationError(
                    f"题目 {answer.question_id} 无效的答案分値: {answer.answer_value}"
                    f"，有效分値为 {sorted(valid_values)}"
                )
            
            answer_dict[answer.question_id] = answer.answer_value
        
        # 5. 计算总分
        total_score = sum(answer.answer_value for answer in data.answers)
        
        # 6. 解析评分规则并确定等级
        scoring_rules = template.parsed_scoring_rules
        interpretation_rules = template.parsed_interpretation_rules
        
        result_level, severity = AssessmentService._determine_level(total_score, scoring_rules)
        
        # 7. 获取结果解释和建议
        interpretation_data = AssessmentService._get_interpretation(severity, interpretation_rules)
        interpretation = interpretation_data.get("description", "")
        recommendations = interpretation_data.get("recommendations", [])
        
        # 8. 准备答案详情（用于存储）
        answers_detail = []
        for question in questions:
            answer_value = answer_dict.get(question.id, 0)
            answer_label = next((opt["label"] for opt in question.parsed_options if opt["value"] == answer_value), "")
            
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
            'severity': severity,
            'interpretation': interpretation
        }
        
        result = result_crud.create_with_user(
            db, obj_in=result_data, user_id=user.id, template_id=data.template_id
        )
        
        # 10. 返回结果
        return AssessmentResultResponse(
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
    def _determine_level(score: int, scoring_rules: dict[str, Any]) -> tuple:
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
    def _get_interpretation(severity: str, interpretation_rules: dict[str, Any]) -> dict[str, Any]:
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
    def _build_unified_trend_meta() -> dict[str, Any]:
        return {
            "index_name": "统一健康指数",
            "index_range": "0-100",
            "direction": "higher_better",
            "default_weight_standard": AssessmentService._UNIFIED_TRACK_WEIGHT["standard"],
            "default_weight_quick": AssessmentService._UNIFIED_TRACK_WEIGHT["quick"],
            "score_formula": "normalized = raw/maxScore; health = normalized(if higher_better) else (1-normalized); daily = weighted_mean(health)*100",
        }

    @staticmethod
    def _build_unified_health_trend(
        trend_rows: list[tuple[AssessmentResult, str | None, str | None, str | None, dict[str, Any] | None]],
    ) -> list[dict[str, Any]]:
        daily_agg: dict[str, dict[str, Any]] = {}

        for result, tpl_name, tpl_category, tpl_track, tpl_scoring in trend_rows:
            category = (tpl_category or "").strip().lower() or None
            track = (tpl_track or "standard").strip().lower()
            weight = AssessmentService._UNIFIED_TRACK_WEIGHT.get(track, AssessmentService._UNIFIED_TRACK_WEIGHT["standard"])

            scoring_max = None
            if isinstance(tpl_scoring, dict):
                maybe_max = tpl_scoring.get("max_score")
                if isinstance(maybe_max, (int, float)) and maybe_max > 0:
                    scoring_max = float(maybe_max)

            if scoring_max is None and category:
                scoring_max = float(AssessmentService._UNIFIED_CATEGORY_MAX_SCORE.get(category, 100))
            if scoring_max is None or scoring_max <= 0:
                scoring_max = 100.0

            raw_normalized = max(0.0, min(float(result.total_score) / scoring_max, 1.0))
            score_direction = "higher_better" if category == "wellbeing" else "higher_worse"
            health_score = raw_normalized if score_direction == "higher_better" else (1.0 - raw_normalized)

            date_key = result.completed_at.strftime("%Y-%m-%d")
            current = daily_agg.get(date_key)
            if current is None:
                current = {
                    "weighted_sum": 0.0,
                    "weight_sum": 0.0,
                    "raw_count": 0,
                    "template_names": set(),
                }
                daily_agg[date_key] = current

            current["weighted_sum"] += health_score * weight
            current["weight_sum"] += weight
            current["raw_count"] += 1
            current["template_names"].add(tpl_name or "未知")

        series: list[dict[str, Any]] = []
        for date_key in sorted(daily_agg.keys()):
            item = daily_agg[date_key]
            weight_sum = float(item["weight_sum"] or 0.0)
            score = round((item["weighted_sum"] / weight_sum) * 100, 1) if weight_sum > 0 else 0.0
            series.append({
                "date": date_key,
                "score": score,
                "raw_count": int(item["raw_count"]),
                "template_count": len(item["template_names"]),
            })

        return series
    
    
    @staticmethod
    def get_user_results(
        db: Session, 
        user: User, 
        template_id: int | None = None,
        limit: int = 10,
        offset: int = 0
    ) -> list[AssessmentHistoryResponse]:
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
        if template_id is not None:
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
            
            history_list.append(AssessmentHistoryResponse(
                id=result.id,
                template_id=result.template_id,
                template_name=template.name if template else "未知量表",
                category=template.category if template else None,
                total_score=result.total_score,
                result_level=result.result_level,
                severity=result.severity,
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
        interpretation_rules = template.parsed_interpretation_rules if template else {}
        scoring_rules = template.parsed_scoring_rules if template else {}
        _, computed_severity = AssessmentService._determine_level(result.total_score, scoring_rules)
        interpretation_data = AssessmentService._get_interpretation(computed_severity, interpretation_rules)
        recommendations = interpretation_data.get("recommendations", [])
        
        return AssessmentResultDetail(
            id=result.id,
            user_id=result.user_id,
            template_id=result.template_id,
            template_name=template.name if template else "未知量表",
            category=template.category if template else None,
            total_score=result.total_score,
            result_level=result.result_level,
            # 存量行可能没有 severity（迁移前的历史数据且模板已删），退回实时计算值。
            severity=result.severity or computed_severity,
            interpretation=result.interpretation,
            recommendations=recommendations,
            completed_at=result.completed_at,
            answers=answers_detail
        )
    
    
    @staticmethod
    def get_user_statistics(db: Session, user: User) -> dict[str, Any]:
        """
        获取用户测评统计（使用 SQL 聚合，避免全量加载到内存）

        Args:
            db: 数据库会话
            user: 当前用户

        Returns:
            统计数据
        """
        from sqlalchemy import func as sa_func

        # 总次数（SQL COUNT，无需加载全部行）
        total_assessments = (
            db.query(sa_func.count(AssessmentResult.id))
            .filter(AssessmentResult.user_id == user.id)
            .scalar()
        ) or 0

        # 按分类统计（SQL GROUP BY）
        by_category_rows = (
            db.query(
                AssessmentTemplate.category,
                sa_func.count(AssessmentResult.id),
            )
            .join(AssessmentTemplate, AssessmentResult.template_id == AssessmentTemplate.id)
            .filter(
                AssessmentResult.user_id == user.id,
                AssessmentTemplate.category.isnot(None),
            )
            .group_by(AssessmentTemplate.category)
            .all()
        )
        by_category: dict[str, int] = {cat: cnt for cat, cnt in by_category_rows}

        # 最近 3 次测评（SQL LIMIT，无需加载全部行再切片）
        latest_rows = (
            db.query(AssessmentResult, AssessmentTemplate.name)
            .outerjoin(AssessmentTemplate, AssessmentResult.template_id == AssessmentTemplate.id)
            .filter(AssessmentResult.user_id == user.id)
            .order_by(AssessmentResult.completed_at.desc())
            .limit(3)
            .all()
        )

        latest_list = [
            {
                "template_name": tpl_name or "未知量表",
                "total_score": result.total_score,
                "result_level": result.result_level,
                "completed_at": result.completed_at.isoformat(),
            }
            for result, tpl_name in latest_rows
        ]

        return {
            "total_assessments": total_assessments,
            "by_category": by_category,
            "latest_results": latest_list,
        }

    @staticmethod
    def get_analytics_data(
        db: Session,
        user: User,
        days: int = 0,
        category: str | None = None
    ) -> dict[str, Any]:
        """
        获取数据分析统计（聚合操作下推到 SQL，仅趋势数据加载明细行）

        Args:
            db: 数据库会话
            user: 当前用户
            days: 时间范围（天数，0表示全部）
            category: 分类筛选

        Returns:
            分析数据字典
        """
        from datetime import datetime, timezone
        from sqlalchemy import func as sa_func

        apply_retention_cleanup_if_enabled(db)
        retention_days = get_analytics_retention_days()
        privacy_notice = f"统计结果默认仅展示近 {retention_days} 天数据，用于校园心理支持，不用于公开排名。"

        def _utcnow() -> datetime:
            """返回与数据库一致的 UTC 时间（SQLite 存储 naive datetime）"""
            return datetime.now(timezone.utc).replace(tzinfo=None)

        # ---- 构建公共过滤基 ----
        base_filters = [AssessmentResult.user_id == user.id]

        effective_cutoff = build_assessment_cutoff(days)
        if effective_cutoff is not None:
            base_filters.append(AssessmentResult.completed_at >= effective_cutoff)

        if category:
            cat_template_ids = [
                t.id for t in template_crud.get_multi(db, filters={'category': category})
            ]
            if not cat_template_ids:
                return {
                    "overview": {
                        "total_count": 0, "average_score": 0,
                        "latest_score": None, "latest_date": None,
                        "frequency_per_week": 0,
                    },
                    "trend_data": [],
                    "unified_trend_data": [],
                    "unified_trend_meta": AssessmentService._build_unified_trend_meta(),
                    "level_distribution": [],
                    "category_comparison": [],
                    "retention_days": retention_days,
                    "privacy_notice": privacy_notice,
                }
            base_filters.append(AssessmentResult.template_id.in_(cat_template_ids))

        # ============ 1. 统计概览（SQL 聚合） ============
        overview_row = (
            db.query(
                sa_func.count(AssessmentResult.id).label("total_count"),
                sa_func.avg(AssessmentResult.total_score).label("avg_score"),
                sa_func.min(AssessmentResult.completed_at).label("first_date"),
            )
            .filter(*base_filters)
            .one()
        )

        total_count = overview_row.total_count or 0

        if total_count == 0:
            return {
                "overview": {
                    "total_count": 0, "average_score": 0,
                    "latest_score": None, "latest_date": None,
                    "frequency_per_week": 0,
                },
                "trend_data": [],
                "unified_trend_data": [],
                "unified_trend_meta": AssessmentService._build_unified_trend_meta(),
                "level_distribution": [],
                "category_comparison": [],
                "retention_days": retention_days,
                "privacy_notice": privacy_notice,
            }

        average_score = round(float(overview_row.avg_score or 0), 1)

        # 最新一条（LIMIT 1）
        latest_result = (
            db.query(AssessmentResult)
            .filter(*base_filters)
            .order_by(AssessmentResult.completed_at.desc())
            .first()
        )
        latest_score = latest_result.total_score if latest_result else None
        latest_date = latest_result.completed_at if latest_result else None

        # 频率
        if total_count > 1 and overview_row.first_date:
            first_date = overview_row.first_date
            # SQLite 返回 naive datetime，确保两侧一致
            if first_date.tzinfo is not None:
                now = datetime.now(timezone.utc)
            else:
                now = _utcnow()
            date_diff = (now - first_date).days
            weeks = max(date_diff / 7, 1)
            frequency_per_week = round(total_count / weeks, 1)
        else:
            frequency_per_week = 0

        overview = {
            "total_count": total_count,
            "average_score": average_score,
            "latest_score": latest_score,
            "latest_date": latest_date,
            "frequency_per_week": frequency_per_week,
        }

        # ============ 2. 等级分布（SQL GROUP BY） ============
        # ⚠️ 同时 GROUP BY `severity`：`result_level` 是各量表自定义文案（开放集合，
        # 「低风险」/「无明显失眠」/「幸福感较低」…），前端拿它上色必然落空；
        # 上色必须走闭集枚举 `severity`。两者一起下发，文案与配色各取所需。
        level_rows = (
            db.query(
                AssessmentResult.result_level,
                AssessmentResult.severity,
                sa_func.count(AssessmentResult.id).label("cnt"),
            )
            .filter(*base_filters, AssessmentResult.result_level.isnot(None))
            .group_by(AssessmentResult.result_level, AssessmentResult.severity)
            .order_by(sa_func.count(AssessmentResult.id).desc())
            .all()
        )

        level_distribution = [
            {
                "level": level,
                "severity": severity,
                "count": cnt,
                "percentage": round((cnt / total_count) * 100, 1),
            }
            for level, severity, cnt in level_rows
        ]

        # ============ 3. 类别对比（SQL GROUP BY + JOIN） ============
        cat_rows = (
            db.query(
                AssessmentTemplate.category,
                AssessmentTemplate.name,
                sa_func.avg(AssessmentResult.total_score).label("avg_score"),
                sa_func.count(AssessmentResult.id).label("cnt"),
            )
            .join(AssessmentTemplate, AssessmentResult.template_id == AssessmentTemplate.id)
            .filter(*base_filters, AssessmentTemplate.category.isnot(None))
            .group_by(AssessmentTemplate.category, AssessmentTemplate.name)
            .order_by(sa_func.avg(AssessmentResult.total_score).desc())
            .all()
        )

        # 每个类别最近一次得分（单次子查询替代 N+1 循环）
        cat_latest: dict[str, int] = {}
        unique_categories = list({cat_name for cat_name, _, _, _ in cat_rows})
        if unique_categories:
            # 使用子查询获取每个类别的最新完成时间
            latest_subq = (
                db.query(
                    AssessmentTemplate.category,
                    sa_func.max(AssessmentResult.completed_at).label("max_date"),
                )
                .join(AssessmentTemplate, AssessmentResult.template_id == AssessmentTemplate.id)
                .filter(*base_filters, AssessmentTemplate.category.in_(unique_categories))
                .group_by(AssessmentTemplate.category)
                .subquery()
            )
            # JOIN 回去获取对应的 total_score
            latest_rows = (
                db.query(AssessmentTemplate.category, AssessmentResult.total_score)
                .join(AssessmentTemplate, AssessmentResult.template_id == AssessmentTemplate.id)
                .join(
                    latest_subq,
                    (AssessmentTemplate.category == latest_subq.c.category)
                    & (AssessmentResult.completed_at == latest_subq.c.max_date),
                )
                .filter(*base_filters)
                .all()
            )
            for cat_name, score in latest_rows:
                if cat_name not in cat_latest:
                    cat_latest[cat_name] = score

        category_comparison = [
            {
                "category": cat_name,
                "template_name": tpl_name,
                "average_score": round(float(avg), 1),
                "count": cnt,
                "latest_score": cat_latest.get(cat_name),
            }
            for cat_name, tpl_name, avg, cnt in cat_rows
        ]

        # ============ 4. 趋势数据（仍需明细行，JOIN 模板名） ============
        trend_rows = (
            db.query(
                AssessmentResult,
                AssessmentTemplate.name,
                AssessmentTemplate.category,
                AssessmentTemplate.track,
                AssessmentTemplate.scoring_rules,
            )
            .outerjoin(AssessmentTemplate, AssessmentResult.template_id == AssessmentTemplate.id)
            .filter(*base_filters)
            .order_by(AssessmentResult.completed_at.asc())
            .all()
        )

        trend_data = [
            {
                "date": result.completed_at.strftime("%Y-%m-%d"),
                "score": result.total_score,
                "level": result.result_level,
                "template_name": tpl_name or "未知",
                "category": tpl_cat,
            }
            for result, tpl_name, tpl_cat, _, _ in trend_rows
        ]

        unified_trend_data = AssessmentService._build_unified_health_trend(trend_rows)

        return {
            "overview": overview,
            "trend_data": trend_data,
            "unified_trend_data": unified_trend_data,
            "unified_trend_meta": AssessmentService._build_unified_trend_meta(),
            "level_distribution": level_distribution,
            "category_comparison": category_comparison,
            "retention_days": retention_days,
            "privacy_notice": privacy_notice,
        }
