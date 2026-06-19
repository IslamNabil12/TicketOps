from fastapi import FastAPI
from pydantic import BaseModel
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="Notification Service")

class NotificationMessage(BaseModel):
    message: str

@app.post("/notify")
def send_notification(notification: NotificationMessage):
    # In a real system, this would send an email, SMS, or Slack message.
    # Here we just log it to standard out.
    logger.info(f"NOTIFICATION SENT: {notification.message}")
    return {"status": "success", "message": "Notification logged"}
