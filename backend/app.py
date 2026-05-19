import os
from flask import Flask, session, redirect, send_from_directory
from backend.database import db
from backend.routes import auth_bp, leads_bp, predictions_bp, analytics_bp, admin_bp

def create_app():
    # Setup flask to serve frontend files as static assets
    frontend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), '../frontend'))
    
    app = Flask(__name__, static_folder=frontend_dir, static_url_path='')
    
    # Configuration
    app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', 'sales_intelligence_jwt_secret_key_1337')
    app.config['SQLALCHEMY_DATABASE_URI'] = os.environ.get('DATABASE_URL', 'sqlite:///sales_intel.db')
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

    # Initialize Database
    db.init_app(app)

    # Register Blueprints
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(leads_bp, url_prefix='/api/leads')
    app.register_blueprint(predictions_bp, url_prefix='/api/predict')
    app.register_blueprint(analytics_bp, url_prefix='/api/analytics')
    app.register_blueprint(admin_bp, url_prefix='/api/admin')

    # Serve index.html
    @app.route('/')
    def index():
        if 'user_id' in session:
            return redirect('/dashboard')
        return app.send_static_file('index.html')

    # Serve dashboard.html
    @app.route('/dashboard')
    def dashboard():
        if 'user_id' not in session:
            return redirect('/')
        return app.send_static_file('dashboard.html')

    # Catch-all route to serve static assets from frontend
    @app.route('/<path:path>')
    def serve_static(path):
        return send_from_directory(app.static_folder, path)

    # Create tables
    with app.app_context():
        db.create_all()

    return app

app = create_app()

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    app.run(host='0.0.0.0', port=port, debug=True)
