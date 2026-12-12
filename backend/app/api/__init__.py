from flask import Flask


def register_blueprints(app: Flask) -> None:
    from .system import bp as system_bp

    app.register_blueprint(system_bp, url_prefix="/api")