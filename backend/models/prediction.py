import json
from datetime import datetime
from backend.database import db

class Prediction(db.Model):
    __tablename__ = 'predictions'

    id = db.Column(db.Integer, primary_key=True)
    lead_id = db.Column(db.Integer, db.ForeignKey('leads.id', ondelete='CASCADE'), nullable=False, unique=True)
    prediction_score = db.Column(db.Float, nullable=False) # 0.0 to 100.0
    risk_level = db.Column(db.String(20), nullable=False) # 'Low', 'Medium', 'High'
    recommendation = db.Column(db.Text, nullable=False)
    factors = db.Column(db.Text, nullable=True) # JSON representation of positive/negative scoring factors
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # Relationships
    lead = db.relationship('Lead', back_populates='prediction')

    def set_factors(self, factors_dict):
        self.factors = json.dumps(factors_dict)

    def get_factors(self):
        if self.factors:
            try:
                return json.loads(self.factors)
            except Exception:
                return {}
        return {}

    def to_dict(self):
        return {
            'id': self.id,
            'lead_id': self.lead_id,
            'prediction_score': self.prediction_score,
            'risk_level': self.risk_level,
            'recommendation': self.recommendation,
            'factors': self.get_factors(),
            'created_at': self.created_at.isoformat()
        }
