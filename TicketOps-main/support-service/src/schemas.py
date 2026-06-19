from pydantic import BaseModel
from datetime import datetime

class AssignmentCreate(BaseModel):
    ticket_id: int
    agent_id: str

class AssignmentResponse(BaseModel):
    id: int
    ticket_id: int
    agent_id: str
    assigned_at: datetime

    class Config:
        from_attributes = True
