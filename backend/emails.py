"""Send transactional email over SMTP."""

from __future__ import annotations

import logging
import os
import smtplib
from email.message import EmailMessage

logger = logging.getLogger(__name__)

SMTP_HOST = "smtp.gmail.com"
SMTP_PORT = 587
SMTP_TIMEOUT_SECONDS = 10


def _send_link(to: str, subject: str, body: str) -> None:
    user = (os.getenv("SMTP_EMAIL_USER") or "").strip()
    sender = (os.getenv("NO_REPLY_EMAIL_ALIAS") or "").strip()
    base_url = (os.getenv("PRODUCT_PUBLIC_BASE_URL") or "").strip().rstrip("/")
    if not user or not sender or not base_url:
        logger.warning(
            "email not sent: SMTP_EMAIL_USER, NO_REPLY_EMAIL_ALIAS and PRODUCT_PUBLIC_BASE_URL must be set"
        )
        return
    message = EmailMessage()
    message["Subject"] = subject
    message["From"] = sender
    message["To"] = to
    message.set_content(body.replace("{base_url}", base_url))
    try:
        with smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=SMTP_TIMEOUT_SECONDS) as smtp:
            smtp.starttls()
            smtp.login(user, os.getenv("SMTP_PASSWORD") or "")
            smtp.send_message(message)
    except (smtplib.SMTPException, OSError):
        logger.exception("email to %s failed", to)


def send_verification_email(product_name: str, to: str, token: str, valid_days: int) -> None:
    days = "1 day" if valid_days == 1 else f"{valid_days} days"
    _send_link(
        to,
        f"Verify your email for {product_name}",
        (
            f"Verify your email for {product_name}\n\n"
            f"Please confirm your email address by clicking the link below:\n\n"
            f"{{base_url}}/verify?token={token}\n\n"
            f"This link expires in {days}.\n\n"
            f"If you did not create an account, you can safely ignore this email.\n"
        ),
    )


def send_password_reset_email(product_name: str, to: str, token: str, valid_minutes: int) -> None:
    window = "1 minute" if valid_minutes == 1 else f"{valid_minutes} minutes"
    _send_link(
        to,
        f"Reset your {product_name} password",
        (
            f"Reset your {product_name} password\n\n"
            f"We received a request to reset your password. Click the link below to choose a new one:\n\n"
            f"{{base_url}}/reset?token={token}\n\n"
            f"This link expires in {window}.\n\n"
            f"If you did not request a password reset, you can safely ignore this email.\n"
        ),
    )
