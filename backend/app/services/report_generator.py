"""Generates a PDF report combining dataset statistics, a correlation
heatmap, the cleaning report, AI-generated insights (if available), and
ML task suggestions -- the sections the spec's REPORT GENERATOR asks for.
"""
from __future__ import annotations

import io

import matplotlib

matplotlib.use("Agg")  # headless rendering -- no display server in this environment
import matplotlib.pyplot as plt
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import (
    Image,
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

BRAND_INDIGO = colors.HexColor("#4f46e5")
BRAND_DARK = colors.HexColor("#1e1b4b")
BORDER_GRAY = colors.HexColor("#e2e8f0")
ROW_ALT = colors.HexColor("#f8fafc")


def _correlation_chart_image(correlation: dict):
    """Renders the correlation matrix as a heatmap PNG. Returns None if
    there aren't enough numerical columns for a matrix to mean anything."""
    columns = correlation.get("columns", [])
    matrix = correlation.get("matrix", [])
    if len(columns) < 2:
        return None

    fig, ax = plt.subplots(figsize=(5, 4))
    im = ax.imshow(matrix, cmap="RdBu_r", vmin=-1, vmax=1)
    ax.set_xticks(range(len(columns)))
    ax.set_yticks(range(len(columns)))
    ax.set_xticklabels(columns, rotation=45, ha="right", fontsize=7)
    ax.set_yticklabels(columns, fontsize=7)
    fig.colorbar(im, ax=ax, fraction=0.046, pad=0.04)
    fig.tight_layout()

    buf = io.BytesIO()
    fig.savefig(buf, format="png", dpi=150)
    plt.close(fig)
    buf.seek(0)
    return buf


def build_report_pdf(
    dataset_name: str,
    summary: dict,
    cleaning_report: dict,
    correlation: dict,
    insights: dict | None = None,
    ml_suggestions: list[dict] | None = None,
) -> bytes:
    """Returns the finished PDF as raw bytes, ready to stream back as a
    FastAPI Response with media_type='application/pdf'."""
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter, topMargin=0.6 * inch, bottomMargin=0.6 * inch)
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle("ReportTitle", parent=styles["Title"], textColor=BRAND_INDIGO)
    h2 = ParagraphStyle("H2", parent=styles["Heading2"], spaceBefore=14, textColor=BRAND_DARK)
    body = styles["BodyText"]

    story = [
        Paragraph("Insight AI \u2014 Dataset Report", title_style),
        Paragraph(dataset_name, styles["Heading3"]),
        Spacer(1, 12),
        Paragraph("Dataset Summary", h2),
    ]

    summary_rows = [
        ["Rows", f"{summary.get('row_count', 0):,}"],
        ["Columns", str(summary.get("column_count", 0))],
        ["Duplicate rows", f"{summary.get('duplicate_rows', 0)} ({summary.get('duplicate_pct', 0)}%)"],
        ["Missing cells", f"{summary.get('missing_cells', 0)} ({summary.get('missing_pct', 0)}%)"],
    ]
    table = Table([["Metric", "Value"]] + summary_rows, colWidths=[200, 250])
    table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), BRAND_INDIGO),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTSIZE", (0, 0), (-1, -1), 9),
                ("GRID", (0, 0), (-1, -1), 0.5, BORDER_GRAY),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, ROW_ALT]),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
            ]
        )
    )
    story.append(table)
    story.append(Spacer(1, 16))

    chart_buf = _correlation_chart_image(correlation)
    if chart_buf:
        story.append(Paragraph("Correlation Matrix", h2))
        story.append(Image(chart_buf, width=4.5 * inch, height=3.6 * inch))
        story.append(Spacer(1, 12))

    story.append(Paragraph("Data Quality Issues", h2))
    issues = cleaning_report.get("issues", [])
    if issues:
        for issue in issues[:10]:
            story.append(Paragraph(f"\u2022 <b>{issue['title']}</b> \u2014 {issue['recommendation']}", body))
    else:
        story.append(Paragraph("No issues detected.", body))

    if insights:
        story.append(PageBreak())
        story.append(Paragraph("AI-Generated Insights", h2))
        story.append(Paragraph(f"<b>Executive Summary:</b> {insights.get('executive_summary', '')}", body))
        story.append(Spacer(1, 8))
        for label, key in [
            ("Trends", "trends"),
            ("Business Insights", "business_insights"),
            ("Risk Factors", "risk_factors"),
            ("Recommendations", "recommendations"),
        ]:
            items = insights.get(key) or []
            if items:
                story.append(Paragraph(f"<b>{label}</b>", body))
                for item in items:
                    story.append(Paragraph(f"\u2022 {item}", body))
                story.append(Spacer(1, 6))

    if ml_suggestions:
        story.append(Spacer(1, 8))
        story.append(Paragraph("Machine Learning Suggestions", h2))
        for s in ml_suggestions:
            task_label = s["task"].replace("_", " ").title()
            story.append(Paragraph(f"<b>{task_label}</b> ({s['confidence']} confidence) \u2014 {s['reason']}", body))
            story.append(Spacer(1, 4))

    story.append(PageBreak())
    story.append(Paragraph("Appendix", h2))
    story.append(
        Paragraph(
            "Generated by Insight AI. This report reflects the dataset's profile at the time it was generated.",
            styles["Italic"],
        )
    )

    doc.build(story)
    buffer.seek(0)
    return buffer.getvalue()
