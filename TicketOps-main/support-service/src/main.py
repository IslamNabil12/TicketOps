from fastapi import FastAPI, Depends, HTTPException
from sqlalchemy.orm import Session
import requests
import os
import logging
from . import models, schemas, database

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

models.Base.metadata.create_all(bind=database.engine)

app = FastAPI(title="Support Service")

TICKET_SERVICE_URL = os.getenv("TICKET_SERVICE_URL", "http://localhost:8001/tickets")
NOTIFICATION_SERVICE_URL = os.getenv("NOTIFICATION_SERVICE_URL", "http://localhost:8004/notify")

def notify(message: str):
    try:
        requests.post(NOTIFICATION_SERVICE_URL, json={"message": message}, timeout=2)
    except Exception as e:
        logger.error(f"Failed to send notification: {e}")

@app.post("/assign", response_model=schemas.AssignmentResponse)
def assign_ticket(assignment: schemas.AssignmentCreate, db: Session = Depends(database.get_db)):
    # Verify ticket exists
    try:
        response = requests.get(f"{TICKET_SERVICE_URL}/{assignment.ticket_id}")
        if response.status_code != 200:
            raise HTTPException(status_code=404, detail="Ticket not found in Ticket Service")
    except requests.exceptions.RequestException:
        raise HTTPException(status_code=503, detail="Ticket Service unavailable")

    db_assignment = models.Assignment(**assignment.model_dump())
    db.add(db_assignment)
    db.commit()
    db.refresh(db_assignment)

    # Update ticket status to In Progress
    try:
        requests.put(f"{TICKET_SERVICE_URL}/{assignment.ticket_id}", json={"status": "In Progress"})
    except requests.exceptions.RequestException:
        logger.error("Failed to update ticket status")

    notify(f"Ticket {assignment.ticket_id} assigned to agent {assignment.agent_id}")
    return db_assignment

@app.post("/resolve/{ticket_id}")
def resolve_ticket(ticket_id: int, db: Session = Depends(database.get_db)):
    assignment = db.query(models.Assignment).filter(models.Assignment.ticket_id == ticket_id).first()
    if not assignment:
        raise HTTPException(status_code=404, detail="Ticket is not assigned to any agent")

    try:
        requests.put(f"{TICKET_SERVICE_URL}/{ticket_id}", json={"status": "Resolved"})
    except requests.exceptions.RequestException:
        raise HTTPException(status_code=503, detail="Ticket Service unavailable")

    notify(f"Ticket {ticket_id} has been resolved")
    return {"message": f"Ticket {ticket_id} resolved successfully"}

@app.get("/assignments", response_model=list[schemas.AssignmentResponse])
def get_assignments(db: Session = Depends(database.get_db)):
    return db.query(models.Assignment).all()

