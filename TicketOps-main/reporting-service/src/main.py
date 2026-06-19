from fastapi import FastAPI, HTTPException
import requests
import os
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="Reporting Service")

TICKET_SERVICE_URL = os.getenv("TICKET_SERVICE_URL", "http://localhost:8001/tickets")

@app.get("/metrics")
def get_metrics():
    try:
        response = requests.get(TICKET_SERVICE_URL)
        if response.status_code != 200:
            raise HTTPException(status_code=503, detail="Ticket Service unavailable")
        
        tickets = response.json()
        total_tickets = len(tickets)
        open_tickets = sum(1 for t in tickets if t["status"] == "Open")
        in_progress_tickets = sum(1 for t in tickets if t["status"] == "In Progress")
        resolved_tickets = sum(1 for t in tickets if t["status"] == "Resolved")
        
        return {
            "total_tickets": total_tickets,
            "open_tickets": open_tickets,
            "in_progress_tickets": in_progress_tickets,
            "resolved_tickets": resolved_tickets
        }
    except requests.exceptions.RequestException:
        logger.error("Failed to fetch tickets from Ticket Service")
        raise HTTPException(status_code=503, detail="Ticket Service unavailable")
