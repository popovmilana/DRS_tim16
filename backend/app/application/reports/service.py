"""Celina 2 - Generisanje administratorskih izvestaja."""

from datetime import datetime, timezone

from ..users.author_service import compute_top_authors
from ...infrastructure.db.repositories.report_repository import (
    ReportRepository,
)
from ...infrastructure.pdf.report_pdf import render_report_pdf
from ...infrastructure.workers.pool import submit


def stats():
    repository = ReportRepository()

    return {
        "generated_at": datetime.now(timezone.utc).strftime(
            "%d.%m.%Y. %H:%M UTC"
        ),
        "top_authors": compute_top_authors(),
        "most_caught_species": repository.most_caught_species(),
        "total_catches": repository.total_catches(),
    }


def generate_pdf():
    data = stats()

    result = submit(render_report_pdf, data)

    return result.get(timeout=30)