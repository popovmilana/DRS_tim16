import os

from flask import Flask

from .config import Config
from .extensions import cors, db, jwt, migrate, socketio


def create_app(config_class=Config) -> Flask:
    app = Flask(__name__)
    app.config.from_object(config_class)
    os.makedirs(app.config["UPLOAD_FOLDER"], exist_ok=True)

    # Infrastructure
    from .infrastructure.cache.redis_client import init_redis
    from .infrastructure.db import models  # noqa: F401  (da ih migracije vide)

    db.init_app(app)
    migrate.init_app(app, db)
    init_redis(app.config["REDIS_URL"])

    # API
    jwt.init_app(app)
    cors.init_app(app, resources={r"/api/*": {"origins": app.config["CLIENT_ORIGINS"]}})
    socketio.init_app(app, cors_allowed_origins=app.config["CLIENT_ORIGINS"])

    from .infrastructure.realtime.events import register_realtime_handlers
    
    register_realtime_handlers(app)

    from .api import register_blueprints
    from .api.errors import register_error_handlers
    from .api.jwt_callbacks import register_jwt_callbacks

    register_error_handlers(app)
    register_jwt_callbacks(jwt)
    register_blueprints(app)
   
    from .cli.seed import register_seed_command

    register_seed_command(app)
    return app