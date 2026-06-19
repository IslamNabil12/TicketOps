from sqlalchemy import Column, Integer, String, DateTime
from datetime import datetime
from .database import Base

class Assignment(Base):
    __tablename__ = "assignments"

    id = Column(Integer, primary_key=True, index=True)
    ticket_id = Column(Integer, index=True)
    agent_id = Column(String(50), index=True)
    assigned_at = Column(DateTime, default=datetime.utcnow)
