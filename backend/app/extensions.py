from flask_cors import CORS
from flask_jwt_extended import JWTManager
from flask_migrate import Migrate
from flask_socketio import SocketIO
from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()
migrate = Migrate(directory="migrations")
jwt = JWTManager()
cors = CORS()
# threading + simple-websocket: pravi WebSocket bez eventlet-a,
# pa multiprocessing (korak 7) radi bez problema
socketio = SocketIO(async_mode="threading")