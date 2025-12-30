from sqlalchemy.orm import Session
from typing import Type, TypeVar, Optional

T = TypeVar('T')

def get_by_id(db: Session, model: Type[T], id: int) -> Optional[T]:
    return db.query(model).filter(model.id == id).first()

def create(db: Session, obj: T) -> T:
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return obj

def update(db: Session, obj: T) -> T:
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return obj

def delete(db: Session, obj: T) -> None:
    db.delete(obj)
    db.commit()