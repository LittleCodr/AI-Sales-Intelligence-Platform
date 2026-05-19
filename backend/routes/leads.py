from flask import Blueprint, request, jsonify, session
from backend.database import db
from backend.models import Lead, Prediction, Activity
from backend.routes.utils import login_required
from backend.services.ai_engine import AIEngine
from datetime import datetime

leads_bp = Blueprint('leads', __name__)

@leads_bp.route('', methods=['GET'])
@login_required
def get_leads():
    user_id = session['user_id']
    role = session['role']
    
    # Query builder
    query = Lead.query
    
    # Non-admins only see their own leads
    if role != 'admin':
        query = query.filter(Lead.user_id == user_id)
        
    # Search filter (applies to name, company, email, industry, notes)
    search = request.args.get('search', '').strip()
    if search:
        search_pattern = f"%{search}%"
        query = query.filter(
            (Lead.name.like(search_pattern)) |
            (Lead.company.like(search_pattern)) |
            (Lead.email.like(search_pattern)) |
            (Lead.industry.like(search_pattern)) |
            (Lead.notes.like(search_pattern))
        )
        
    # Dropdown filters
    industry = request.args.get('industry', '').strip()
    if industry:
        query = query.filter(Lead.industry == industry)
        
    status = request.args.get('status', '').strip()
    if status:
        query = query.filter(Lead.status == status)
        
    source = request.args.get('source', '').strip()
    if source:
        query = query.filter(Lead.source == source)
        
    # Value range filters
    min_value = request.args.get('min_value')
    if min_value:
        try:
            query = query.filter(Lead.deal_value >= float(min_value))
        except ValueError:
            pass
            
    max_value = request.args.get('max_value')
    if max_value:
        try:
            query = query.filter(Lead.deal_value <= float(max_value))
        except ValueError:
            pass

    # Order by updated_at desc
    leads = query.order_by(Lead.updated_at.desc()).all()
    return jsonify([lead.to_dict() for lead in leads]), 200

@leads_bp.route('/<int:lead_id>', methods=['GET'])
@login_required
def get_lead(lead_id):
    lead = Lead.query.get_or_404(lead_id)
    
    # Auth check: Owner or Admin
    if session['role'] != 'admin' and lead.user_id != session['user_id']:
        return jsonify({'error': 'Access denied.'}), 403
        
    return jsonify(lead.to_dict()), 200

@leads_bp.route('', methods=['POST'])
@login_required
def create_lead():
    data = request.get_json() or {}
    name = data.get('name', '').strip()
    company = data.get('company', '').strip()
    industry = data.get('industry', '').strip()
    
    if not name or not company or not industry:
        return jsonify({'error': 'Name, Company, and Industry are required.'}), 400
        
    deal_value = 0.0
    if 'deal_value' in data and data['deal_value'] != '':
        try:
            deal_value = float(data['deal_value'])
        except ValueError:
            return jsonify({'error': 'Deal value must be a number.'}), 400

    engagement_score = 1
    if 'engagement_score' in data and data['engagement_score'] != '':
        try:
            engagement_score = int(data['engagement_score'])
            if not (1 <= engagement_score <= 10):
                raise ValueError()
        except ValueError:
            return jsonify({'error': 'Engagement score must be between 1 and 10.'}), 400

    try:
        new_lead = Lead(
            name=name,
            company=company,
            email=data.get('email', '').strip() or None,
            phone=data.get('phone', '').strip() or None,
            deal_value=deal_value,
            industry=industry,
            status=data.get('status', 'New'),
            source=data.get('source', 'Website'),
            engagement_score=engagement_score,
            notes=data.get('notes', '').strip() or None,
            user_id=session['user_id']
        )
        
        db.session.add(new_lead)
        db.session.flush() # Flushes to database to populate new_lead.id

        # Generate AI Prediction automatically
        pred_data = AIEngine.predict_deal(new_lead)
        new_pred = Prediction(
            lead_id=new_lead.id,
            prediction_score=pred_data['prediction_score'],
            risk_level=pred_data['risk_level'],
            recommendation=pred_data['recommendation']
        )
        new_pred.set_factors(pred_data['factors'])
        db.session.add(new_pred)

        # Log Activity
        activity = Activity(
            user_id=session['user_id'],
            lead_id=new_lead.id,
            action='Create Lead',
            description=f"Created lead '{name}' from '{company}' with deal value ${deal_value:,.2f}."
        )
        db.session.add(activity)

        db.session.commit()
        return jsonify(new_lead.to_dict()), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Database error: {str(e)}'}), 500

@leads_bp.route('/<int:lead_id>', methods=['PUT'])
@login_required
def update_lead(lead_id):
    lead = Lead.query.get_or_404(lead_id)

    # Auth check: Owner or Admin
    if session['role'] != 'admin' and lead.user_id != session['user_id']:
        return jsonify({'error': 'Access denied.'}), 403

    data = request.get_json() or {}
    
    # Essential checks
    name = data.get('name', '').strip()
    company = data.get('company', '').strip()
    industry = data.get('industry', '').strip()
    
    if not name or not company or not industry:
        return jsonify({'error': 'Name, Company, and Industry are required.'}), 400

    deal_value = 0.0
    if 'deal_value' in data and data['deal_value'] != '':
        try:
            deal_value = float(data['deal_value'])
        except ValueError:
            return jsonify({'error': 'Deal value must be a number.'}), 400

    engagement_score = 1
    if 'engagement_score' in data and data['engagement_score'] != '':
        try:
            engagement_score = int(data['engagement_score'])
            if not (1 <= engagement_score <= 10):
                raise ValueError()
        except ValueError:
            return jsonify({'error': 'Engagement score must be between 1 and 10.'}), 400

    try:
        lead.name = name
        lead.company = company
        lead.email = data.get('email', '').strip() or None
        lead.phone = data.get('phone', '').strip() or None
        lead.deal_value = deal_value
        lead.industry = industry
        lead.status = data.get('status', 'New')
        lead.source = data.get('source', 'Website')
        lead.engagement_score = engagement_score
        lead.notes = data.get('notes', '').strip() or None
        lead.updated_at = datetime.utcnow()

        # Update or Create AI Prediction
        pred_data = AIEngine.predict_deal(lead)
        if lead.prediction:
            lead.prediction.prediction_score = pred_data['prediction_score']
            lead.prediction.risk_level = pred_data['risk_level']
            lead.prediction.recommendation = pred_data['recommendation']
            lead.prediction.set_factors(pred_data['factors'])
            lead.prediction.created_at = datetime.utcnow()
        else:
            new_pred = Prediction(
                lead_id=lead.id,
                prediction_score=pred_data['prediction_score'],
                risk_level=pred_data['risk_level'],
                recommendation=pred_data['recommendation']
            )
            new_pred.set_factors(pred_data['factors'])
            db.session.add(new_pred)

        # Log Activity
        activity = Activity(
            user_id=session['user_id'],
            lead_id=lead.id,
            action='Update Lead',
            description=f"Updated lead '{name}' details."
        )
        db.session.add(activity)

        db.session.commit()
        return jsonify(lead.to_dict()), 200

    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Database error: {str(e)}'}), 500

@leads_bp.route('/<int:lead_id>', methods=['DELETE'])
@login_required
def delete_lead(lead_id):
    lead = Lead.query.get_or_404(lead_id)

    # Auth check: Owner or Admin
    if session['role'] != 'admin' and lead.user_id != session['user_id']:
        return jsonify({'error': 'Access denied.'}), 403

    try:
        # Log Activity
        activity = Activity(
            user_id=session['user_id'],
            action='Delete Lead',
            description=f"Deleted lead '{lead.name}' from '{lead.company}'."
        )
        db.session.add(activity)
        
        db.session.delete(lead)
        db.session.commit()
        return jsonify({'message': 'Lead deleted successfully'}), 200

    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Database error: {str(e)}'}), 500
