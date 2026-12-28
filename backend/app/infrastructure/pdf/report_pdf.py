from io import BytesIO
from pathlib import Path
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)


FONT_DIR = Path(__file__).parent / "fonts"

PRIMARY = colors.HexColor("#0C6B70")
DARK = colors.HexColor("#0F2A3A")
LIGHT = colors.HexColor("#F1F7F8")
BORDER = colors.HexColor("#DCE5E8")


def register_fonts():
    pdfmetrics.registerFont(
        TTFont("DRS-Regular", str(FONT_DIR / "DejaVuSans.ttf"))
    )
    pdfmetrics.registerFont(
        TTFont("DRS-Bold", str(FONT_DIR / "DejaVuSans-Bold.ttf"))
    )


def render_report_pdf(data: dict) -> bytes:
    register_fonts()

    buffer = BytesIO()

    document = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=20 * mm,
        leftMargin=20 * mm,
        topMargin=20 * mm,
        bottomMargin=20 * mm,
        title="Izveštaj o ribolovnim lokacijama i ulovima",
    )

    title_style = ParagraphStyle(
        "ReportTitle",
        fontName="DRS-Bold",
        fontSize=20,
        leading=26,
        textColor=PRIMARY,
    )

    heading_style = ParagraphStyle(
        "ReportHeading",
        fontName="DRS-Bold",
        fontSize=13,
        leading=18,
        textColor=DARK,
    )

    body_style = ParagraphStyle(
        "ReportBody",
        fontName="DRS-Regular",
        fontSize=10,
        leading=15,
        textColor=DARK,
    )

    header_style = ParagraphStyle(
        "TableHeader",
        fontName="DRS-Bold",
        fontSize=9,
        leading=13,
        textColor=colors.white,
    )

    story = [
        Paragraph(
            "Izveštaj o ribolovnim lokacijama i ulovima",
            title_style,
        ),
        Spacer(1, 4 * mm),
        Paragraph(
            f"Datum generisanja: {escape(data['generated_at'])}",
            body_style,
        ),
        Spacer(1, 10 * mm),
        Paragraph("Top 5 autora", heading_style),
        Spacer(1, 3 * mm),
    ]

    authors = data["top_authors"]

    if authors:
        rows = [[
            Paragraph("Rang", header_style),
            Paragraph("Autor", header_style),
            Paragraph("Lokacije", header_style),
            Paragraph("Prosečna ocena", header_style),
        ]]

        for index, author in enumerate(authors, start=1):
            name = escape(
                f"{author['first_name']} {author['last_name']}"
            )

            average = (
                f"{author['average_rating']:.2f}"
                .replace(".", ",")
            )

            rows.append([
                str(index),
                Paragraph(name, body_style),
                str(author["location_count"]),
                average,
            ])

        table = Table(
            rows,
            colWidths=[18 * mm, 72 * mm, 30 * mm, 50 * mm],
            repeatRows=1,
        )

        table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), PRIMARY),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1),
             [colors.white, LIGHT]),
            ("FONTNAME", (0, 1), (-1, -1), "DRS-Regular"),
            ("FONTSIZE", (0, 1), (-1, -1), 10),
            ("TEXTCOLOR", (0, 1), (-1, -1), DARK),
            ("ALIGN", (2, 1), (-1, -1), "CENTER"),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 10),
            ("TOPPADDING", (0, 0), (-1, -1), 10),
            ("LINEBELOW", (0, 1), (-1, -1), 0.5, BORDER),
        ]))

        story.append(table)

    else:
        story.append(
            Paragraph("Još nema ocenjenih autora.", body_style)
        )

    story.extend([
        Spacer(1, 10 * mm),
        Paragraph(
            "Najčešće ulovljena vrsta ribe",
            heading_style,
        ),
        Spacer(1, 3 * mm),
    ])

    most_caught = data["most_caught_species"]

    if most_caught:
        species = escape(most_caught["species"].capitalize())

        story.append(
            Paragraph(
                f"{species} — broj ulova: {most_caught['count']}",
                body_style,
            )
        )
    else:
        story.append(
            Paragraph("Još nema evidentiranih ulova.", body_style)
        )

    story.extend([
        Spacer(1, 10 * mm),
        Paragraph("Ukupan broj ulova", heading_style),
        Spacer(1, 3 * mm),
        Paragraph(str(data["total_catches"]), body_style),
    ])

    document.build(story)

    return buffer.getvalue()