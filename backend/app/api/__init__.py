from flask import Flask, app


def register_blueprints(app: Flask) -> None:
    from .auth.routes import bp as auth_bp
    from .catches.routes import bp as catches_bp
    from .forecast.routes import bp as forecast_bp
    from .locations.routes import bp as locations_bp
    from .reports.routes import bp as reports_bp
    from .system import bp as system_bp
    from .users.routes import bp as users_bp
    from .uploads.routes import bp as uploads_bp
    from .profile.routes import bp as profile_bp

    app.register_blueprint(system_bp, url_prefix="/api")
    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(users_bp, url_prefix="/api/users")
    app.register_blueprint(locations_bp, url_prefix="/api/locations")
    app.register_blueprint(catches_bp, url_prefix="/api/catches")
    app.register_blueprint(forecast_bp, url_prefix="/api/forecast")
    app.register_blueprint(reports_bp, url_prefix="/api/reports")
    app.register_blueprint(uploads_bp, url_prefix="/api/uploads")
    app.register_blueprint(profile_bp, url_prefix="/api/profile")