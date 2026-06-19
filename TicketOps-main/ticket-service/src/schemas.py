from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class TicketBase(BaseModel):
    title: str
    description: str
    priority: Optional[str] = "Low"

class TicketCreate(TicketBase):
    pass

class TicketUpdate(BaseModel):
    status: str

class TicketPriorityUpdate(BaseModel):
    priority: str

class TicketResponse(TicketBase):
    id: int
    status: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class CommentCreate(BaseModel):
    agent_id: str
    content: str

class CommentResponse(BaseModel):
    id: int
    ticket_id: int
    agent_id: str
    content: str
    created_at: datetime

    class Config:
        from_attributes = True

