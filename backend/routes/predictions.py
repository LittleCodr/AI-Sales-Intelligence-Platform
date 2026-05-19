from flask import Blueprint, request, jsonify, session
from backend.database import db
from backend.models import Lead, Prediction, Activity
from backend.routes.utils import login_required
from backend.services.ai_engine import AIEngine

predictions_bp = Blueprint('predictions', __name__)

@predictions_bp.route('', methods=['POST'])
@login_required
def predict():
    data = request.get_json() or {}
    lead_id = data.get('lead_id')
    
    # 1. Existing Lead Prediction
    if lead_id:
        lead = Lead.query.get(lead_id)
        if not lead:
            return jsonify({'error': 'Lead not found.'}), 404
            
        # Auth check: Owner or Admin
        if session['role'] != 'admin' and lead.user_id != session['user_id']:
            return jsonify({'error': 'Access denied.'}), 403
            
        try:
            pred_data = AIEngine.predict_deal(lead)
            
            # Save or Update Prediction in DB
            pred = Prediction.query.filter_by(lead_id=lead.id).first()
            if not pred:
                pred = Prediction(
                    lead_id=lead.id,
                    prediction_score=pred_data['prediction_score'],
                    risk_level=pred_data['risk_level'],
                    recommendation=pred_data['recommendation']
                )
                db.session.add(pred)
            else:
                pred.prediction_score = pred_data['prediction_score']
                pred.risk_level = pred_data['risk_level']
                pred.recommendation = pred_data['recommendation']
            
            pred.set_factors(pred_data['factors'])
            
            # Log Activity
            activity = Activity(
                user_id=session['user_id'],
                lead_id=lead.id,
                action='Run Prediction',
                description=f"Generated AI prediction for lead '{lead.name}': {pred_data['prediction_score']}% probability."
            )
            db.session.add(activity)
            db.session.commit()
            
            return jsonify({
                'success_probability': pred_data['prediction_score'],
                'risk_level': pred_data['risk_level'],
                'recommendation': pred_data['recommendation'],
                'factors': pred_data['factors'],
                'lead': lead.to_dict()
            }), 200
            
        except Exception as e:
            db.session.rollback()
            return jsonify({'error': f'Database error: {str(e)}'}), 500

    # 2. Simulator Mode (Predict from raw inputs before saving)
    else:
        name = data.get('name', 'Draft Deal')
        company = data.get('company', 'Draft Company')
        deal_value = 0.0
        try:
            if 'deal_value' in data and data['deal_value'] != '':
                deal_value = float(data['deal_value'])
        except ValueError:
            return jsonify({'error': 'Deal value must be a number.'}), 400
            
        engagement_score = 1
        try:
            if 'engagement_score' in data and data['engagement_score'] != '':
                engagement_score = int(data['engagement_score'])
        except ValueError:
            return jsonify({'error': 'Engagement score must be between 1 and 10.'}), 400

        # Construct a transient lead object
        transient_lead = Lead(
            name=name,
            company=company,
            deal_value=deal_value,
            industry=data.get('industry', 'Tech'),
            status=data.get('status', 'New'),
            source=data.get('source', 'Website'),
            engagement_score=engagement_score,
            notes=data.get('notes', '')
        )
        
        pred_data = AIEngine.predict_deal(transient_lead)
        
        return jsonify({
            'success_probability': pred_data['prediction_score'],
            'risk_level': pred_data['risk_level'],
            'recommendation': pred_data['recommendation'],
            'factors': pred_data['factors']
        }), 200
