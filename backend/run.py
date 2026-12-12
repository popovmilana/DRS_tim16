import os

from app import create_app
from app.extensions import socketio
from app.infrastructure.workers.pool import init_workers

if __name__ == "__main__":
    app = create_app()
    init_workers(app.config["WORKER_PROCESSES"])
    socketio.run(app, host="0.0.0.0", port=int(os.getenv("PORT", "5000")),
                 debug=True, use_reloader=False, allow_unsafe_werkzeug=True)