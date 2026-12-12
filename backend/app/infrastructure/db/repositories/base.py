from typing import Generic, List, Optional, Type, TypeVar

from ....extensions import db

T = TypeVar("T")


class BaseRepository(Generic[T]):
    model: Type[T]

    def get(self, entity_id: int) -> Optional[T]:
        return db.session.get(self.model, entity_id)

    def list(self) -> List[T]:
        return list(db.session.scalars(db.select(self.model)))

    def add(self, entity: T) -> T:
        db.session.add(entity)
        db.session.flush()  # entity dobija id pre commit-a
        return entity

    def delete(self, entity: T) -> None:
        db.session.delete(entity)

    @staticmethod
    def commit() -> None:
        db.session.commit()

    @staticmethod
    def rollback() -> None:
        db.session.rollback()