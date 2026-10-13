"""
情绪打卡相关模型
"""
from sqlalchemy import Column, DateTime, ForeignKey, Index, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.db.base import Base


class MoodCheckin(Base):
    """用户情绪打卡表"""
    __tablename__ = "mood_checkins"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    checkin_date = Column(String(10), nullable=False, index=True)  # YYYY-MM-DD
    mood_score = Column(Integer, nullable=False)  # 1-5
    energy_score = Column(Integer, nullable=True)  # 1-5（可选）
    stress_score = Column(Integer, nullable=True)  # 1-5（可选）
    note = Column(Text, nullable=True)  # 可选备注
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # 关系：属于某个用户
    user = relationship("User", backref="mood_checkins")

    __table_args__ = (
        UniqueConstraint("user_id", "checkin_date", name="uq_mood_checkins_user_date"),
        Index("ix_mood_checkins_user_date_desc", "user_id", checkin_date.desc()),
        # 注意：checkin_date 列上已有 index=True，会自动生成同名索引
        # ix_mood_checkins_checkin_date，此处不可再显式声明，否则 create_all
        # 在全新库上会重复执行同名 CREATE INDEX 而报错。
    )

    def __repr__(self):
        return (
            f"<MoodCheckin(id={self.id}, user_id={self.user_id}, "
            f"checkin_date='{self.checkin_date}', mood_score={self.mood_score})>"
        )

