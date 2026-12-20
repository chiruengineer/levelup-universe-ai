import os

from sqlalchemy import Column, ForeignKey, Integer, String, create_engine, event
from sqlalchemy.orm import declarative_base, sessionmaker


def make_engine(url):
    engine = create_engine(url)
    if engine.dialect.name == "sqlite":

        @event.listens_for(engine, "connect")
        def enable_foreign_keys(connection, _):
            connection.execute("PRAGMA foreign_keys=ON")

    return engine


engine = make_engine(os.getenv("DATABASE_URL", "sqlite:///levelup.db"))
Session = sessionmaker(engine, expire_on_commit=False)
Base = declarative_base()


class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True)
    email = Column(String, unique=True, nullable=False)
    password = Column(String, nullable=False)
    profile = Column(String)


class Login(Base):
    __tablename__ = "sessions"
    token = Column(String, primary_key=True)
    uid = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    expires = Column(Integer, nullable=False)


class Reward(Base):
    __tablename__ = "rewards"
    uid = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    lab = Column(String, primary_key=True)
    xp = Column(Integer, nullable=False)
    earned = Column(Integer, nullable=False)
