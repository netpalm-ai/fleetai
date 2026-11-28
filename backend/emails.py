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
        f"Confirm your {product_name} email",
        (
            f"Hi,\n\n"
            f"Thanks for creating a {product_name} account. Please confirm your email so we can "
            f"finish setting things up:\n\n"
            f"{{base_url}}/verify?token={token}\n\n"
            f"This link works for {days}. If you didn't create an account, you can ignore this "
            f"message.\n\n"
            f"— The {product_name} team\n"
        ),
    )


def send_password_reset_email(product_name: str, to: str, token: str, valid_minutes: int) -> None:
    window = "1 minute" if valid_minutes == 1 else f"{valid_minutes} minutes"
    _send_link(
        to,
        f"Reset your {product_name} password",
        (
            f"Hi,\n\n"
            f"We received a request to reset the password for your {product_name} account. "
            f"You can choose a new one here:\n\n"
            f"{{base_url}}/reset?token={token}\n\n"
            f"This link works for {window}. If you didn't ask for a reset, you can ignore this "
            f"email—your password will stay the same.\n\n"
            f"— The {product_name} team\n"
        ),
    )
