from flask import Blueprint, request, jsonify, session
from backend.database import db
from backend.models import User, Activity

auth_bp = Blueprint('auth', __name__)

@auth_bp.route('/signup', methods=['POST'])
def signup():
    data = request.get_json() or {}
    username = data.get('username', '').strip()
    email = data.get('email', '').strip()
    password = data.get('password', '')

    if not username or not email or not password:
        return jsonify({'error': 'All fields are required.'}), 400

    if len(password) < 6:
        return jsonify({'error': 'Password must be at least 6 characters.'}), 400

    # Check if user already exists
    if User.query.filter((User.username == username) | (User.email == email)).first():
        return jsonify({'error': 'Username or email already exists.'}), 409

    # Check if this is the first user
    is_first_user = User.query.count() == 0
    role = 'admin' if is_first_user else 'user'

    try:
        new_user = User(username=username, email=email, role=role)
        new_user.set_password(password)
        db.session.add(new_user)
        db.session.commit()

        # Log session
        session['user_id'] = new_user.id
        session['username'] = new_user.username
        session['role'] = new_user.role

        # Log activity
        activity = Activity(
            user_id=new_user.id,
            action='Signup',
            description=f"User {username} registered successfully as {role}."
        )
        db.session.add(activity)
        db.session.commit()

        return jsonify({
            'message': 'Signup successful',
            'user': new_user.to_dict()
        }), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': f'Database error: {str(e)}'}), 500

@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    email_or_username = data.get('email_or_username', '').strip()
    password = data.get('password', '')

    if not email_or_username or not password:
        return jsonify({'error': 'Credentials are required.'}), 400

    user = User.query.filter(
        (User.username == email_or_username) | (User.email == email_or_username)
    ).first()

    if not user or not user.check_password(password):
        return jsonify({'error': 'Invalid username/email or password.'}), 401

    session['user_id'] = user.id
    session['username'] = user.username
    session['role'] = user.role

    # Log activity
    activity = Activity(
        user_id=user.id,
        action='Login',
        description=f"User {user.username} logged in."
    )
    db.session.add(activity)
    db.session.commit()

    return jsonify({
        'message': 'Login successful',
        'user': user.to_dict()
    }), 200

@auth_bp.route('/logout', methods=['POST'])
def logout():
    username = session.get('username')
    user_id = session.get('user_id')
    
    if user_id:
        # Log activity before session clear
        try:
            activity = Activity(
                user_id=user_id,
                action='Logout',
                description=f"User {username} logged out."
            )
            db.session.add(activity)
            db.session.commit()
        except Exception:
            pass # Non-critical if fails on logout

    session.clear()
    return jsonify({'message': 'Logged out successfully'}), 200

@auth_bp.route('/me', methods=['GET'])
def me():
    if 'user_id' not in session:
        return jsonify({'user': None}), 200
    
    user = User.query.get(session['user_id'])
    if not user:
        session.clear()
        return jsonify({'user': None}), 200

    return jsonify({'user': user.to_dict()}), 200
