from flask import Blueprint, jsonify, request, session
from backend.database import db
from backend.models import User, Lead, Prediction, Activity
from backend.routes.utils import admin_required

admin_bp = Blueprint('admin', __name__)

@admin_bp.route('/stats', methods=['GET'])
@admin_required
def get_platform_stats():
    total_users = User.query.count()
    total_leads = Lead.query.count()
    total_predictions = Prediction.query.count()
    
    # Calculate global pipeline value
    global_pipeline = db.session.query(db.func.sum(Lead.deal_value)).scalar() or 0.0
    
    # Active vs closed deals
    active_deals = Lead.query.filter(Lead.status.in_(['Contacted', 'Qualified', 'Proposal'])).count()
    won_deals = Lead.query.filter_by(status='Won').count()
    lost_deals = Lead.query.filter_by(status='Lost').count()

    # User lead distribution
    users = User.query.all()
    user_distribution = []
    for u in users:
        user_distribution.append({
            'username': u.username,
            'email': u.email,
            'role': u.role,
            'leads_count': len(u.leads)
        })

    return jsonify({
        'total_users': total_users,
        'total_leads': total_leads,
        'total_predictions': total_predictions,
        'global_pipeline': round(global_pipeline, 2),
        'deal_breakdown': {
            'active': active_deals,
            'won': won_deals,
            'lost': lost_deals
        },
        'user_distribution': user_distribution
    }), 200

@admin_bp.route('/users', methods=['GET'])
@admin_required
def get_users():
    users = User.query.order_by(User.created_at.desc()).all()
    user_list = []
    for u in users:
        u_dict = u.to_dict()
        u_dict['leads_count'] = len(u.leads)
        user_list.append(u_dict)
    return jsonify(user_list), 200

@admin_bp.route('/users/<int:target_user_id>/role', methods=['PUT'])
@admin_required
def update_user_role(target_user_id):
    # Cannot change own role
    if target_user_id == session['user_id']:
        return jsonify({'error': 'Cannot modify your own role.'}), 400
        
    user = User.query.get_or_404(target_user_id)
    data = request.get_json() or {}
    new_role = data.get('role')
    
    if new_role not in ['user', 'admin']:
        return jsonify({'error': "Invalid role. Must be 'user' or 'admin'."}), 400
        
    try:
        user.role = new_role
        
        # Log Admin activity
        activity = Activity(
            user_id=session['user_id'],
            action='Admin Role Change',
            description=f"Admin updated role for user '{user.username}' to '{new_role}'."
        )
        db.session.add(activity)
        db.session.commit()
        
        return jsonify({'message': f'Role updated to {new_role}', 'user': user.to_dict()}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Database error: {str(e)}'}), 500

@admin_bp.route('/users/<int:target_user_id>', methods=['DELETE'])
@admin_required
def delete_user(target_user_id):
    # Cannot delete self
    if target_user_id == session['user_id']:
        return jsonify({'error': 'Cannot delete your own account.'}), 400
        
    user = User.query.get_or_404(target_user_id)
    username = user.username
    
    try:
        # Log Admin activity
        activity = Activity(
            user_id=session['user_id'],
            action='Admin Delete User',
            description=f"Admin deleted user account '{username}' (associated leads removed)."
        )
        db.session.add(activity)
        
        db.session.delete(user)
        db.session.commit()
        return jsonify({'message': f"User '{username}' and their leads deleted successfully."}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Database error: {str(e)}'}), 500
