"""Invoice / statement generation (XLSX + PDF) from the master file.

No heavy dependencies: XLSX via openpyxl, PDF via a small stdlib writer.
Company details come from config.json / environment so Papa can set the
real Shadhin Music letterhead data once, without touching code.
"""
from __future__ import annotations

import json
import os
import re
from datetime import date
from pathlib import Path

import openpyxl
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side

from .core import Master

DEFAULT_COMPANY = {
    "name": "Shadhin Music",
    "tagline": "Partner Royalty / Revenue Share",
    "address": "",
    "email": "",
    "phone": "",
    "currency": "BDT (Tk)",
    "footer": "This is a computer-generated invoice from the Shadhin HR Agent master report.",
}


def load_company(base: Path) -> dict:
    cfg = dict(DEFAULT_COMPANY)
    cfg_file = base / "config.json"
    if cfg_file.exists():
        try:
            cfg.update(json.loads(cfg_file.read_text(encoding="utf-8")).get("company", {}))
        except Exception:
            pass
    for k in cfg:
        env = os.environ.get(f"COMPANY_{k.upper()}")
        if env:
            cfg[k] = env
    return cfg


_ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
         "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen",
         "Eighteen", "Nineteen"]
_TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"]


def amount_in_words(n: float) -> str:
    """Bangladeshi lakh/crore wording, e.g. 1,25,000 -> One Lakh Twenty Five Thousand."""
    n = int(round(abs(n)))
    if n == 0:
        return "Zero Taka Only"

    def two(x):
        return (_TENS[x // 10] + (" " + _ONES[x % 10] if x % 10 else "")) if x >= 20 else _ONES[x]

    def three(x):
        return (_ONES[x // 100] + " Hundred" + (" " + two(x % 100) if x % 100 else "")) if x >= 100 else two(x)

    parts = []
    crore, rem = divmod(n, 10_000_000)
    lakh, rem = divmod(rem, 100_000)
    thousand, rem = divmod(rem, 1_000)
    if crore:
        parts.append(three(crore) + " Crore")
    if lakh:
        parts.append(two(lakh) + " Lakh")
    if thousand:
        parts.append(two(thousand) + " Thousand")
    if rem:
        parts.append(three(rem))
    return " ".join(parts) + " Taka Only"


def money(v: float) -> str:
    return f"{v:,.2f}"


def build_invoice_data(master: Master, partner_name: str, period_name: str | None = None,
                       only_due: bool = True) -> dict:
    matches = master.find_partners(partner_name, limit=1)
    if not matches:
        raise ValueError(f"Partner not found: {partner_name}")
    partner = matches[0]
    totals = master.partner_totals(partner)
    if period_name:
        per = master.find_period(period_name)
        if not per:
            raise ValueError(f"Period not found: {period_name}")
        rows = [master.period_data(partner, per)]
    elif only_due:
        rows = totals["periods_with_due"]
    else:
        rows = [r for r in totals["periods"] if r["bill"] or r["bill_paid"]]
    slug = re.sub(r"[^A-Za-z0-9]+", "-", partner.name).strip("-")
    return {
        "partner": partner.name,
        "serial": partner.serial,
        "agreement": partner.agreement,
        "rows": rows,
        "total_bill": sum(r["bill"] for r in rows),
        "total_paid": sum(r["bill_paid"] for r in rows),
        "total_due": sum(r["due"] for r in rows),
        "grand_total_due_all_periods": totals["total_due"],
        "invoice_no": f"SM-{date.today():%Y%m}-{slug[:18].upper()}",
        "date": date.today().isoformat(),
    }


def invoice_xlsx(data: dict, company: dict, out: Path) -> Path:
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Invoice"
    ws.sheet_properties.pageSetUpPr.fitToPage = True
    ws.page_setup.orientation, ws.page_setup.paperSize, ws.page_setup.fitToWidth = "portrait", ws.PAPERSIZE_A4, 1
    widths = [34, 16, 18, 16, 16]
    for i, w in enumerate(widths, 1):
        ws.column_dimensions[openpyxl.utils.get_column_letter(i)].width = w
    navy, gold = "06283D", "00AEEF"
    thin = Border(*[Side(style="thin", color="D9D9D9")] * 4)
    logo = Path(__file__).resolve().parent.parent / "static" / "assets" / "shadhin-logo.png"
    if logo.exists():
        try:
            from openpyxl.drawing.image import Image as XLImage
            img = XLImage(str(logo)); img.width, img.height = 210, 58
            ws.add_image(img, "A1"); ws.row_dimensions[1].height = 46
        except Exception:
            pass
    ws.merge_cells("A1:E1"); c = ws["A1"]; c.value = "" if logo.exists() else company["name"]
    c.font = Font(size=20, bold=True, color=navy)
    ws.merge_cells("A2:E2"); ws["A2"].value = company.get("tagline", "")
    ws["A2"].font = Font(size=10, italic=True, color="666666")
    meta = [company.get("address"), company.get("email"), company.get("phone")]
    ws.merge_cells("A3:E3"); ws["A3"].value = "  |  ".join(x for x in meta if x)
    ws["A3"].font = Font(size=9, color="666666")
    ws.merge_cells("A5:E5"); c = ws["A5"]; c.value = "INVOICE / PAYMENT DUE STATEMENT"
    c.font = Font(size=13, bold=True, color="FFFFFF"); c.fill = PatternFill("solid", fgColor=navy)
    c.alignment = Alignment(horizontal="center", vertical="center"); ws.row_dimensions[5].height = 26
    info = [("Invoice No", data["invoice_no"]), ("Date", data["date"]),
            ("Partner", data["partner"]), ("Agreement Date", data["agreement"] or "-"),
            ("Currency", company.get("currency", "BDT (Tk)"))]
    r = 7
    for k, v in info:
        ws.cell(r, 1, k).font = Font(bold=True, color=navy)
        ws.merge_cells(start_row=r, start_column=2, end_row=r, end_column=5)
        ws.cell(r, 2, v); r += 1
    r += 1
    heads = ["Period", "Bill (Tk)", "Invoice Received", "Paid (Tk)", "Due (Tk)"]
    for i, h in enumerate(heads, 1):
        c = ws.cell(r, i, h); c.font = Font(bold=True, color="FFFFFF")
        c.fill = PatternFill("solid", fgColor=gold); c.alignment = Alignment(horizontal="center")
        c.border = thin
    r += 1
    for row in data["rows"]:
        vals = [row["period"], row["bill"], row["invoice_received"], row["bill_paid"], row["due"]]
        for i, v in enumerate(vals, 1):
            c = ws.cell(r, i, v); c.border = thin
            if i > 1:
                c.number_format = '#,##0.00'; c.alignment = Alignment(horizontal="right")
        r += 1
    for label, val in [("Total Bill", data["total_bill"]), ("Total Paid", data["total_paid"]),
                       ("TOTAL DUE", data["total_due"])]:
        ws.merge_cells(start_row=r, start_column=1, end_row=r, end_column=4)
        c = ws.cell(r, 1, label); c.alignment = Alignment(horizontal="right")
        c.font = Font(bold=True, color=navy if label != "TOTAL DUE" else "FFFFFF")
        if label == "TOTAL DUE":
            for i in range(1, 6):
                ws.cell(r, i).fill = PatternFill("solid", fgColor=navy)
        c = ws.cell(r, 5, val); c.number_format = '#,##0.00'
        c.font = Font(bold=True, color="FFFFFF" if label == "TOTAL DUE" else navy)
        c.alignment = Alignment(horizontal="right"); r += 1
    r += 1
    ws.merge_cells(start_row=r, start_column=1, end_row=r, end_column=5)
    ws.cell(r, 1, f"In words: {amount_in_words(data['total_due'])}").font = Font(italic=True)
    r += 2
    ws.merge_cells(start_row=r, start_column=1, end_row=r, end_column=5)
    ws.cell(r, 1, company.get("footer", "")).font = Font(size=8, color="888888")
    ws.print_title_rows = "1:5"
    out.parent.mkdir(parents=True, exist_ok=True)
    wb.save(out)
    return out


def _pdf_escape(s: str) -> str:
    return s.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")


def invoice_pdf(data: dict, company: dict, out: Path) -> Path:
    lines = [
        (company["name"], 20, True), (company.get("tagline", ""), 10, False),
        ("  |  ".join(x for x in [company.get("address"), company.get("email"), company.get("phone")] if x), 9, False),
        ("", 10, False), ("INVOICE / PAYMENT DUE STATEMENT", 14, True), ("", 10, False),
        (f"Invoice No: {data['invoice_no']}    Date: {data['date']}", 11, False),
        (f"Partner: {data['partner']}", 11, True),
        (f"Agreement Date: {data['agreement'] or '-'}    Currency: {company.get('currency','BDT (Tk)')}", 11, False),
        ("", 10, False),
        (f"{'Period':<28}{'Bill':>14}{'Invoice':>14}{'Paid':>14}{'Due':>14}", 10, True),
        ("-" * 84, 10, False),
    ]
    for row in data["rows"]:
        lines.append((f"{row['period'][:27]:<28}{money(row['bill']):>14}"
                      f"{money(row['invoice_received']):>14}{money(row['bill_paid']):>14}"
                      f"{money(row['due']):>14}", 10, False))
    lines += [("-" * 84, 10, False),
              (f"{'TOTAL DUE (Tk)':<70}{money(data['total_due']):>14}", 12, True),
              ("", 10, False), (f"In words: {amount_in_words(data['total_due'])}", 10, False),
              ("", 10, False), (company.get("footer", ""), 8, False)]
    # paginate at 46 lines
    pages = [lines[i:i + 46] for i in range(0, len(lines), 46)] or [[]]
    objects, offsets = [], []

    def add(obj: bytes):
        objects.append(obj)
        return len(objects)

    font_r = add(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>")
    font_b = add(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>")
    page_ids = []
    content_ids = []
    for page in pages:
        stream = ["BT"]
        y = 800
        for text, size, bold in page:
            safe = _pdf_escape(text.encode("latin-1", "replace").decode("latin-1"))
            stream.append(f"/{'FB' if bold else 'FR'} {size} Tf 40 {y} Td ({safe}) Tj -40 {-y} Td")
            y -= size + 6
        stream.append("ET")
        raw = "\n".join(stream).encode("latin-1")
        content_ids.append(add(b"<< /Length %d >>\nstream\n" % len(raw) + raw + b"\nendstream"))
    pages_id_placeholder = len(objects) + len(pages) + 1
    for cid in content_ids:
        page_ids.append(add(
            f"<< /Type /Page /Parent {pages_id_placeholder} 0 R /MediaBox [0 0 595 842] "
            f"/Contents {cid} 0 R /Resources << /Font << /FR {font_r} 0 R /FB {font_b} 0 R >> >> >>".encode()))
    pages_id = add(f"<< /Type /Pages /Kids [{' '.join(f'{i} 0 R' for i in page_ids)}] /Count {len(page_ids)} >>".encode())
    assert pages_id == pages_id_placeholder
    catalog_id = add(f"<< /Type /Catalog /Pages {pages_id} 0 R >>".encode())
    out.parent.mkdir(parents=True, exist_ok=True)
    with open(out, "wb") as f:
        f.write(b"%PDF-1.4\n")
        for i, obj in enumerate(objects, 1):
            offsets.append(f.tell())
            f.write(f"{i} 0 obj\n".encode() + obj + b"\nendobj\n")
        xref = f.tell()
        f.write(f"xref\n0 {len(objects) + 1}\n0000000000 65535 f \n".encode())
        for off in offsets:
            f.write(f"{off:010d} 00000 n \n".encode())
        f.write(f"trailer\n<< /Size {len(objects) + 1} /Root {catalog_id} 0 R >>\nstartxref\n{xref}\n%%EOF\n".encode())
    return out


def generate_invoice(master: Master, partner_name: str, out_dir: Path,
                     period_name: str | None = None, only_due: bool = True) -> dict:
    company = load_company(out_dir.parent)
    data = build_invoice_data(master, partner_name, period_name, only_due)
    slug = re.sub(r"[^A-Za-z0-9]+", "-", data["partner"]).strip("-")
    stem = f"Invoice-{slug}-{data['date']}"
    xlsx = invoice_xlsx(data, company, out_dir / f"{stem}.xlsx")
    pdf = invoice_pdf(data, company, out_dir / f"{stem}.pdf")
    return {**data, "xlsx": str(xlsx), "pdf": str(pdf),
            "amount_in_words": amount_in_words(data["total_due"])}
