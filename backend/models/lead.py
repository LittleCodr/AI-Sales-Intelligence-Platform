from datetime import datetime
from backend.database import db

class Lead(db.Model):
    __tablename__ = 'leads'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    company = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120), nullable=True)
    phone = db.Column(db.String(20), nullable=True)
    deal_value = db.Column(db.Float, default=0.0)
    industry = db.Column(db.String(50), nullable=False)
    status = db.Column(db.String(20), default='New') # 'New', 'Contacted', 'Qualified', 'Proposal', 'Won', 'Lost'
    source = db.Column(db.String(50), default='Website') # 'Website', 'Cold Email', 'Referral', 'LinkedIn', 'Event'
    engagement_score = db.Column(db.Integer, default=1) # 1 to 10
    notes = db.Column(db.Text, nullable=True)
    
    user_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    prediction = db.relationship('Prediction', back_populates='lead', uselist=False, cascade="all, delete-orphan")
    activities = db.relationship('Activity', backref='lead', lazy=True, cascade="all, delete-orphan")

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'company': self.company,
            'email': self.email,
            'phone': self.phone,
            'deal_value': self.deal_value,
            'industry': self.industry,
            'status': self.status,
            'source': self.source,
            'engagement_score': self.engagement_score,
            'notes': self.notes,
            'user_id': self.user_id,
            'owner_name': self.owner.username if self.owner else None,
            'created_at': self.created_at.isoformat(),
            'updated_at': self.updated_at.isoformat(),
            'prediction': self.prediction.to_dict() if self.prediction else None
        }
