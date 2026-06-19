from fastapi import FastAPI, Depends, HTTPException
from sqlalchemy.orm import Session
import requests
import os
import logging
from . import models, schemas, database

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Create database tables
models.Base.metadata.create_all(bind=database.engine)

app = FastAPI(title="Ticket Service")

NOTIFICATION_SERVICE_URL = os.getenv("NOTIFICATION_SERVICE_URL", "http://localhost:8004/notify")

def notify(message: str):
    try:
        requests.post(NOTIFICATION_SERVICE_URL, json={"message": message}, timeout=2)
    except Exception as e:
        logger.error(f"Failed to send notification: {e}")

@app.post("/tickets", response_model=schemas.TicketResponse)
def create_ticket(ticket: schemas.TicketCreate, db: Session = Depends(database.get_db)):
    db_ticket = models.Ticket(**ticket.model_dump())
    db.add(db_ticket)
    db.commit()
    db.refresh(db_ticket)
    notify(f"New ticket created: {db_ticket.title}")
    return db_ticket

@app.get("/tickets", response_model=list[schemas.TicketResponse])
def get_tickets(skip: int = 0, limit: int = 100, db: Session = Depends(database.get_db)):
    tickets = db.query(models.Ticket).offset(skip).limit(limit).all()
    return tickets

@app.get("/tickets/{ticket_id}", response_model=schemas.TicketResponse)
def get_ticket(ticket_id: int, db: Session = Depends(database.get_db)):
    ticket = db.query(models.Ticket).filter(models.Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket

@app.put("/tickets/{ticket_id}", response_model=schemas.TicketResponse)
def update_ticket_status(ticket_id: int, status_update: schemas.TicketUpdate, db: Session = Depends(database.get_db)):
    ticket = db.query(models.Ticket).filter(models.Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    ticket.status = status_update.status
    db.commit()
    db.refresh(ticket)
    notify(f"Ticket {ticket.id} status updated to {ticket.status}")
    return ticket

@app.put("/tickets/{ticket_id}/priority", response_model=schemas.TicketResponse)
def update_ticket_priority(ticket_id: int, priority_update: schemas.TicketPriorityUpdate, db: Session = Depends(database.get_db)):
    valid_priorities = ["Low", "Medium", "High"]
    if priority_update.priority not in valid_priorities:
        raise HTTPException(status_code=400, detail=f"Invalid priority. Must be one of: {valid_priorities}")
    ticket = db.query(models.Ticket).filter(models.Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    ticket.priority = priority_update.priority
    db.commit()
    db.refresh(ticket)
    notify(f"Ticket {ticket.id} priority set to {ticket.priority}")
    return ticket

@app.post("/tickets/{ticket_id}/comments", response_model=schemas.CommentResponse)
def add_comment(ticket_id: int, comment: schemas.CommentCreate, db: Session = Depends(database.get_db)):
    ticket = db.query(models.Ticket).filter(models.Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    db_comment = models.Comment(ticket_id=ticket_id, **comment.model_dump())
    db.add(db_comment)
    db.commit()
    db.refresh(db_comment)
    notify(f"Agent {comment.agent_id} commented on ticket {ticket_id}")
    return db_comment

@app.get("/tickets/{ticket_id}/comments", response_model=list[schemas.CommentResponse])
def get_comments(ticket_id: int, db: Session = Depends(database.get_db)):
    ticket = db.query(models.Ticket).filter(models.Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return db.query(models.Comment).filter(models.Comment.ticket_id == ticket_id).order_by(models.Comment.created_at).all()
