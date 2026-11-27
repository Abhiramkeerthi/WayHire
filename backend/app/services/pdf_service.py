"""Renders the final career report as a PDF with ReportLab."""
from io import BytesIO
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

INDIGO = colors.HexColor("#4F46E5")
GREY = colors.HexColor("#6B7280")


def _p(text, style):
    return Paragraph(escape(str(text)), style)


def build_report_pdf(report: dict, interview: dict | None = None) -> bytes:
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer, pagesize=A4, leftMargin=20 * mm, rightMargin=20 * mm,
        topMargin=18 * mm, bottomMargin=18 * mm, title="WayHire Career Report",
    )

    base = getSampleStyleSheet()
    title = ParagraphStyle("t", parent=base["Title"], textColor=INDIGO, fontSize=24)
    h2 = ParagraphStyle("h2", parent=base["Heading2"], textColor=INDIGO, spaceBefore=14)
    body = ParagraphStyle("b", parent=base["BodyText"], leading=15)
    small = ParagraphStyle("s", parent=body, textColor=GREY, fontSize=9)
    bullet = ParagraphStyle("bl", parent=body, leftIndent=12, bulletIndent=0)

    scores = report.get("scores", {})
    target = report.get("target", {})
    candidate = report.get("candidate", {}).get("identity", {})

    story = [
        _p("WayHire Career Readiness Report", title),
        _p(
            f"{candidate.get('name') or 'Candidate'}  |  Target role: "
            f"{target.get('role') or '-'}  |  Company: {target.get('company') or 'Industry standard'}",
            small,
        ),
        Spacer(1, 8),
    ]

    rows = [["Overall match", f"{scores.get('overall', 0)}%"],
            ["ATS score", f"{scores.get('ats', 0)}%"]]
    if scores.get("job_match") is not None:
        rows.append(["Job match", f"{scores['job_match']}%"])
    if interview and interview.get("overall") is not None:
        rows.append(["Interview performance", f"{interview['overall']}%"])

    table = Table(rows, colWidths=[90 * mm, 40 * mm])
    table.setStyle(TableStyle([
        ("FONTSIZE", (0, 0), (-1, -1), 11),
        ("TEXTCOLOR", (1, 0), (1, -1), INDIGO),
        ("FONTNAME", (1, 0), (1, -1), "Helvetica-Bold"),
        ("LINEBELOW", (0, 0), (-1, -1), 0.4, colors.lightgrey),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ]))
    story += [table, Spacer(1, 6)]

    if report.get("summary"):
        story += [_p("Summary", h2), _p(report["summary"], body)]

    ats = report.get("ats", {})
    if ats.get("strengths"):
        story.append(_p("Key strengths", h2))
        story += [Paragraph(escape(s), bullet, bulletText="•") for s in ats["strengths"]]
    if ats.get("weaknesses"):
        story.append(_p("Areas to improve", h2))
        story += [Paragraph(escape(s), bullet, bulletText="•") for s in ats["weaknesses"]]

    match = report.get("job_match", {})
    if match.get("has_requirements"):
        story.append(_p("Skills vs. requirements", h2))
        story.append(_p("Matched: " + (", ".join(match["matched_skills"]) or "none"), body))
        story.append(_p("Missing: " + (", ".join(match["missing_skills"]) or "none"), body))

    if report.get("suggestions"):
        story.append(_p("Recommendations", h2))
        story += [Paragraph(escape(s), bullet, bulletText="•") for s in report["suggestions"]]

    roadmap = report.get("roadmap", {})
    if roadmap.get("weekly_plan"):
        story.append(_p("30-day learning plan", h2))
        for week in roadmap["weekly_plan"]:
            story.append(_p(f"{week.get('week', '')}: {week.get('title', '')} "
                            f"({week.get('hours', '')})", body))
            story += [Paragraph(escape(t), bullet, bulletText="-") for t in week.get("tasks", [])]

    if interview and interview.get("answers"):
        story.append(_p("Mock interview", h2))
        for item in interview["answers"]:
            story.append(_p(f"Q: {item.get('question', '')}", body))
            evaluation = item.get("evaluation", {})
            story.append(_p(f"Score: {evaluation.get('overall', 0)}%  -  {evaluation.get('feedback', '')}", small))
            story.append(Spacer(1, 4))

    advice = report.get("career_advice", {})
    if advice.get("text"):
        story += [_p("AI career coach", h2), _p(advice["text"], body)]

    doc.build(story)
    return buffer.getvalue()
