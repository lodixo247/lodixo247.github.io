"""Create a small SYNTHETIC master with the exact real layout (for demo/tests).
No real partner data. Run: python -m shadhin_hr_agent.sample data/master.xlsx"""
import sys
from pathlib import Path

import openpyxl
from openpyxl.utils import get_column_letter

PERIODS = ["Up to Feb'23 bill", "March'23 bill", "Oct'26 to Nov'26 Bill"]
PARTNERS = [
    ("01", "Demo Music Station", [(100000, 100000), (25000, 25000), (40000, 0)]),
    ("02", "Example Records", [(50000, 20000), (30000, 30000), (60000, 10000)]),
    ("03", "Sample Podcast", [(0, 0), (12000, 12000), (15000, 15000)]),
]


def make_sample(path):
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Partner Report"
    headers = ["Sl N0", "Row Labels", "Total Payment Due", "Agreement Status"]
    for p in PERIODS:
        headers += [p, "Report Sent", "Invoice Received", "Bill Paid", "Paid Date", "Due"]
    headers += [None, "Total Paid Amount"]
    for c, h in enumerate(headers, 1):
        if h:
            ws.cell(2, c, h)
    ws.cell(1, 2, "Total Amount")
    for c in range(3, len(headers) + 1):
        letter = get_column_letter(c)
        ws.cell(1, c, f"=SUM({letter}3:{letter}420)")
    due_cols, paid_cols = [], []
    for i in range(len(PERIODS)):
        due_cols.append(get_column_letter(5 + i * 6 + 5))
        paid_cols.append(get_column_letter(5 + i * 6 + 3))
    total_paid_col = 5 + len(PERIODS) * 6 + 1
    for r, (serial, name, rows) in enumerate(PARTNERS, 3):
        ws.cell(r, 1, serial); ws.cell(r, 2, name)
        for i, (bill, paid) in enumerate(rows):
            c = 5 + i * 6
            ws.cell(r, c, bill); ws.cell(r, c + 1, "Done")
            ws.cell(r, c + 2, bill if paid else 0); ws.cell(r, c + 3, paid)
            ws.cell(r, c + 4, "01-01-26" if paid else None)
            ws.cell(r, c + 5, f"=SUM({get_column_letter(c)}{r}-{get_column_letter(c+3)}{r})")
        ws.cell(r, 3, "=SUM(" + ",".join(f"{c}{r}" for c in due_cols) + ")")
        ws.cell(r, total_paid_col, "=SUM(" + ",".join(f"{c}{r}" for c in paid_cols) + ")")
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    wb.save(path)
    return path


if __name__ == "__main__":
    print(make_sample(sys.argv[1] if len(sys.argv) > 1 else "data/master.xlsx"))
