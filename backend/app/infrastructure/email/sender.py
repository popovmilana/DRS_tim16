import smtplib
import ssl
import certifi
from email.message import EmailMessage

from flask import current_app

from ..workers.pool import submit


def send_email(settings: dict, recipient: str, subject: str, text: str):
    message = EmailMessage()
    message["From"] = settings["sender"]
    message["To"] = recipient
    message["Subject"] = subject
    message.set_content(text)

    with smtplib.SMTP(
        settings["host"],
        settings["port"],
        timeout=10,
    ) as smtp:

        if settings["use_tls"]:
            context = ssl.create_default_context(
                cafile=certifi.where()
            )
            smtp.starttls(context=context)
        if settings["username"]:
            smtp.login(
                settings["username"],
                settings["password"],
            )

        smtp.send_message(message)


def queue_email(recipient: str, subject: str, text: str):
    config = current_app.config

    settings = {
        "host": config["SMTP_HOST"],
        "port": config["SMTP_PORT"],
        "sender": config["SMTP_FROM"],
        "username": config["SMTP_USERNAME"],
        "password": config["SMTP_PASSWORD"],
        "use_tls": config["SMTP_USE_TLS"],
    }

    submit(send_email, settings, recipient, subject, text)