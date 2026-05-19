from flask import Blueprint, jsonify, session
from backend.database import db
from backend.models import Lead, Prediction, Activity, User
from backend.routes.utils import login_required
from collections import defaultdict
from datetime import datetime

analytics_bp = Blueprint('analytics', __name__)

@analytics_bp.route('', methods=['GET'])
@login_required
def get_analytics():
    user_id = session['user_id']
    role = session['role']

    # 1. Fetch leads scoped by role
    if role == 'admin':
        leads = Lead.query.all()
        activities = Activity.query.order_by(Activity.created_at.desc()).limit(15).all()
    else:
        leads = Lead.query.filter_by(user_id=user_id).all()
        activities = Activity.query.filter_by(user_id=user_id).order_by(Activity.created_at.desc()).limit(15).all()

    # 2. Basic Metrics
    total_leads = len(leads)
    active_deals = sum(1 for l in leads if l.status in ['Contacted', 'Qualified', 'Proposal'])
    won_leads = sum(1 for l in leads if l.status == 'Won')
    lost_leads = sum(1 for l in leads if l.status == 'Lost')
    
    # Conversion Rate
    closed_deals = won_leads + lost_leads
    conversion_rate = round((won_leads / closed_deals * 100), 1) if closed_deals > 0 else 0.0

    # Revenue
    total_pipeline = sum(l.deal_value for l in leads if l.status not in ['Won', 'Lost'])
    won_revenue = sum(l.deal_value for l in leads if l.status == 'Won')

    # AI Predictions summary
    predictions = [l.prediction for l in leads if l.prediction]
    avg_probability = 0.0
    risk_dist = {'Low': 0, 'Medium': 0, 'High': 0}
    
    if predictions:
        avg_probability = round(sum(p.prediction_score for p in predictions) / len(predictions), 1)
        for p in predictions:
            risk_dist[p.risk_level] = risk_dist.get(p.risk_level, 0) + 1

    # 3. Conversion Funnel (Stages)
    funnel = {
        'New': sum(1 for l in leads if l.status == 'New'),
        'Contacted': sum(1 for l in leads if l.status == 'Contacted'),
        'Qualified': sum(1 for l in leads if l.status == 'Qualified'),
        'Proposal': sum(1 for l in leads if l.status == 'Proposal'),
        'Won': won_leads
    }

    # 4. Industry breakdown (total deal value & count per industry)
    industry_data = defaultdict(lambda: {'value': 0.0, 'count': 0})
    for l in leads:
        ind = l.industry or 'Other'
        industry_data[ind]['value'] += l.deal_value
        industry_data[ind]['count'] += 1

    formatted_industry = []
    for ind, stats in industry_data.items():
        formatted_industry.append({
            'industry': ind,
            'value': round(stats['value'], 2),
            'count': stats['count']
        })
    # Sort by total value descending
    formatted_industry.sort(key=lambda x: x['value'], reverse=True)

    # 5. Monthly Sales Progression (group won deals by month)
    monthly_sales = defaultdict(float)
    for l in leads:
        if l.status == 'Won':
            # Format: 'YYYY-MM'
            month_key = l.updated_at.strftime('%Y-%b')
            monthly_sales[month_key] += l.deal_value

    # Fill in current and past few months if empty to look nice
    # We will sort the keys chronologically
    sorted_months = sorted(monthly_sales.keys(), key=lambda x: datetime.strptime(x, '%Y-%b'))
    formatted_monthly = [{'month': m, 'revenue': round(monthly_sales[m], 2)} for m in sorted_months]

    # If no monthly data, add current month with 0.0 to avoid empty charts
    if not formatted_monthly:
        formatted_monthly.append({
            'month': datetime.utcnow().strftime('%Y-%b'),
            'revenue': 0.0
        })

    # 6. Source Breakdown
    source_dist = defaultdict(int)
    for l in leads:
        source_dist[l.source or 'Website'] += 1

    return jsonify({
        'metrics': {
            'total_leads': total_leads,
            'active_deals': active_deals,
            'won_deals': won_leads,
            'lost_deals': lost_leads,
            'conversion_rate': conversion_rate,
            'pipeline_value': round(total_pipeline, 2),
            'won_revenue': round(won_revenue, 2),
            'average_win_probability': avg_probability,
            'risk_distribution': risk_dist
        },
        'funnel': funnel,
        'industry_distribution': formatted_industry,
        'monthly_sales': formatted_monthly,
        'source_distribution': dict(source_dist),
        'recent_activities': [act.to_dict() for act in activities]
    }), 200
