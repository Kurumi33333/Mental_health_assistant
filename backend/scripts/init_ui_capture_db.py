"""Create capture DB tables while de-duplicating one legacy index definition in metadata."""
from app.db.base import Base
from app.db.session import engine

mood_table = Base.metadata.tables["mood_checkins"]
duplicate_indexes = [
    index for index in mood_table.indexes
    if index.name == "ix_mood_checkins_checkin_date"
]
for extra_index in duplicate_indexes[1:]:
    mood_table.indexes.discard(extra_index)

Base.metadata.create_all(bind=engine)
print("UI capture database ready")
