from datetime import datetime
from backend.database import db

class Activity(db.Model):
    __tablename__ = 'activities'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    lead_id = db.Column(db.Integer, db.ForeignKey('leads.id', ondelete='SET NULL'), nullable=True)
    action = db.Column(db.String(50), nullable=False) # e.g., 'Created', 'Updated', 'Deleted', 'Predicted'
    description = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'username': self.user.username if self.user else 'Unknown',
            'lead_id': self.lead_id,
            'lead_name': self.lead.name if self.lead else None,
            'lead_company': self.lead.company if self.lead else None,
            'action': self.action,
            'description': self.description,
            'created_at': self.created_at.isoformat()
        }
