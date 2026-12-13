FROM python:3.9-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /app

# pipenv 2025.0.4 je poslednja verzija koja radi sa Python-om 3.9
RUN pip install pipenv==2025.0.4
COPY Pipfile Pipfile.lock ./
RUN pipenv install --system --deploy

COPY . .

# Aplikacija ne radi kao root
RUN useradd --system --create-home app && mkdir -p /app/uploads && chown -R app /app
USER app

EXPOSE 5000

# 1 worker (Socket.IO bez message queue-a mora u jednom procesu), niti za paralelne zahteve
CMD ["sh", "-c", "flask --app wsgi db upgrade && exec gunicorn --worker-class gthread --workers 1 --threads 50 --bind 0.0.0.0:5000 wsgi:app"]