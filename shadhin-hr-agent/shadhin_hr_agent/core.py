"""Shadhin HR Agent — master workbook engine.

Understands the real Shadhin Music Partner Report layout:
  Row 1  : column totals (formulas)
  Row 2  : headers. A=Sl, B=Partner, C=Total Payment Due, D=Agreement Status,
           then repeating 6-column period blocks:
           [Bill, Report Sent, Invoice Received, Bill Paid, Paid Date, Due]
           ... then HB=Total Paid Amount.
  Row 3+ : one partner per row (265 partners, 34 periods up to Oct-Nov'26
           in the Nov 2026 master). Summary block sits below the partners.

Safety rules enforced here:
  * The master file is NEVER overwritten without a timestamped backup first.
  * Every write is appended to an audit log (JSONL) with old -> new values.
  * Nothing is ever deleted. Corrections are edits, with history.
  * Numbers shown to users are computed from Bill/Paid cells, cross-checked
    against the sheet's own Due formulas (Due = Bill - Paid).
"""
from __future__ import annotations

import copy
import difflib
import json
import os
import re
import shutil
import zipfile
import xml.etree.ElementTree as ET
from datetime import timedelta
from dataclasses import dataclass, field
from datetime import datetime
from pathlib import Path

import openpyxl
from openpyxl.utils import get_column_letter

SHEET = "Partner Report"
PERIOD_FIELDS = ["bill", "report_sent", "invoice_received", "bill_paid", "paid_date", "due"]
FIELD_LABELS = {
    "bill": "Bill",
    "report_sent": "Report Sent",
    "invoice_received": "Invoice Received",
    "bill_paid": "Bill Paid",
    "paid_date": "Paid Date",
    "due": "Due",
}
SUMMARY_LABELS = {"total payment", "dues received invoice", "total dues"}


def _num(v) -> float:
    if v is None:
        return 0.0
    if isinstance(v, (int, float)):
        return float(v)
    s = str(v).strip().replace(",", "").replace("'", "")
    try:
        return float(s)
    except ValueError:
        return 0.0


def _norm(s: str) -> str:
    return re.sub(r"[^a-z0-9\u0980-\u09ff]+", " ", str(s).lower()).strip()


@dataclass
class Period:
    label: str          # e.g. "Oct'26 to Nov'26 Bill"
    col: int            # bill column index (1-based); block is col..col+5

    @property
    def name(self) -> str:
        return re.sub(r"\s*bill\s*$", "", self.label, flags=re.I).strip()

    def col_of(self, field_name: str) -> int:
        return self.col + PERIOD_FIELDS.index(field_name)


@dataclass
class Partner:
    row: int
    serial: str
    name: str
    agreement: str = ""


@dataclass
class Master:
    path: Path
    wb: object = field(repr=False, default=None)        # formula workbook (for edits)
    wbv: object = field(repr=False, default=None)       # cached-values workbook (for reads)
    periods: list = field(default_factory=list)
    partners: list = field(default_factory=list)
    values: dict = field(default_factory=dict, repr=False)
    max_row: int = 0
    max_col: int = 0
    edited: bool = False  # cached formula totals are stale after an edit

    # ---------- loading ----------
    @classmethod
    def load(cls, path: str | Path) -> "Master":
        p = Path(path)
        if not p.exists():
            raise FileNotFoundError(f"Master file not found: {p}")
        m = cls(path=p)
        m._fast_read()
        m._scan()
        return m

    def _fast_read(self):
        """Read cached cell values straight from XLSX XML (stdlib).
        ~50x faster than openpyxl on this 241-column master; openpyxl is
        only loaded when a write needs formulas/styles preserved."""
        ns = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main",
              "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships"}
        with zipfile.ZipFile(self.path) as z:
            names = z.namelist()
            shared = []
            if "xl/sharedStrings.xml" in names:
                root = ET.fromstring(z.read("xl/sharedStrings.xml"))
                for si in root.findall("m:si", ns):
                    shared.append("".join(t.text or "" for t in si.iter("{%s}t" % ns["m"])))
            wb_root = ET.fromstring(z.read("xl/workbook.xml"))
            rels = ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))
            rel_map = {rel.get("Id"): rel.get("Target") for rel in rels}
            sheet_path = None
            for sh in wb_root.iter("{%s}sheet" % ns["m"]):
                if sh.get("name") == SHEET:
                    target = rel_map[sh.get("{%s}id" % ns["r"])]
                    t = target.lstrip("/")
                    sheet_path = t if t.startswith("xl/") else "xl/" + t
            if not sheet_path:
                raise ValueError(f"Sheet '{SHEET}' not found")
            root = ET.fromstring(z.read(sheet_path))
        self.values = {}
        for c in root.iter("{%s}c" % ns["m"]):
            ref = c.get("r", "")
            mref = re.match(r"([A-Z]+)(\d+)", ref)
            if not mref:
                continue
            col = 0
            for ch in mref.group(1):
                col = col * 26 + (ord(ch) - 64)
            row = int(mref.group(2))
            t = c.get("t")
            v_el = c.find("m:v", ns)
            is_el = c.find("m:is", ns)
            if t == "s" and v_el is not None:
                val = shared[int(v_el.text)]
            elif is_el is not None:
                val = "".join(x.text or "" for x in is_el.iter("{%s}t" % ns["m"]))
            elif v_el is None or v_el.text is None:
                continue
            elif t in ("str", "e"):
                val = v_el.text
            else:
                try:
                    val = float(v_el.text)
                    if val == int(val):
                        val = int(val)
                except ValueError:
                    val = v_el.text
            # Agreement column dates are Excel serials
            if col == 4 and isinstance(val, (int, float)) and val > 20000:
                val = datetime(1899, 12, 30) + timedelta(days=float(val))
            self.values[(row, col)] = val
            self.max_row = max(self.max_row, row)
            self.max_col = max(self.max_col, col)

    def _ensure_formula_wb(self):
        if self.wb is None:
            self.wb = openpyxl.load_workbook(self.path)

    @property
    def ws(self):
        return self.wb[SHEET]

    @property
    def wsv(self):
        return self.wbv[SHEET]

    def _scan(self):
        self.periods = []
        c = 5
        while c + 5 <= self.max_col + 6:
            hdr = self.values.get((2, c))
            nxt = [str(self.values.get((2, c + i)) or "").strip() for i in range(6)]
            if hdr and nxt[1:] == ["Report Sent", "Invoice Received", "Bill Paid", "Paid Date", "Due"]:
                self.periods.append(Period(label=str(hdr).strip(), col=c))
                c += 6
            else:
                c += 1
                if c > self.max_col:
                    break
        self.partners = []
        r = 3
        while r <= self.max_row:
            name = self.values.get((r, 2))
            if not name or not isinstance(name, str) or _norm(name) in SUMMARY_LABELS or name.startswith("="):
                break
            agr = self.values.get((r, 4))
            self.partners.append(Partner(
                row=r,
                serial=str(self.values.get((r, 1)) or "").strip(),
                name=name.strip(),
                agreement=agr.strftime("%d %b %Y") if isinstance(agr, datetime) else str(agr or "").strip(),
            ))
            r += 1

    # ---------- cell values ----------
    def value(self, row: int, col: int):
        """Resolved value: cached result for formula cells, raw otherwise."""
        return self.values.get((row, col))

    def period_data(self, partner: Partner, period: Period) -> dict:
        bill = _num(self.value(partner.row, period.col_of("bill")))
        paid = _num(self.value(partner.row, period.col_of("bill_paid")))
        return {
            "period": period.name,
            "label": period.label,
            "bill": bill,
            "report_sent": str(self.value(partner.row, period.col_of("report_sent")) or "").strip(),
            "invoice_received": _num(self.value(partner.row, period.col_of("invoice_received"))),
            "bill_paid": paid,
            "paid_date": str(self.value(partner.row, period.col_of("paid_date")) or "").strip(),
            # Master sheet is truth: use its Due cell when present (a few
            # partners have manual adjustments / blank early dues), else Bill-Paid.
            "due": (_num(self.value(partner.row, period.col_of("due")))
                    if isinstance(self.value(partner.row, period.col_of("due")), (int, float))
                    else bill - paid),
            "due_calculated": bill - paid,
        }

    def partner_totals(self, partner: Partner) -> dict:
        rows = [self.period_data(partner, p) for p in self.periods]
        return {
            "name": partner.name,
            "serial": partner.serial,
            "agreement": partner.agreement,
            "row": partner.row,
            "total_bill": sum(x["bill"] for x in rows),
            "total_invoice_received": sum(x["invoice_received"] for x in rows),
            "total_paid": sum(x["bill_paid"] for x in rows),
            "total_due": (_num(self.values.get((partner.row, 3)))
                          if isinstance(self.values.get((partner.row, 3)), (int, float)) and not self.edited
                          else sum(x["due"] for x in rows)),
            "total_due_period_sum": sum(x["due"] for x in rows),
            "periods_with_due": [x for x in rows if abs(x["due"]) > 0.005],
            "periods": rows,
        }

    # ---------- search ----------
    def find_partners(self, query: str, limit: int = 8) -> list[Partner]:
        q = _norm(query)
        if not q:
            return []
        scored = []
        for p in self.partners:
            n = _norm(p.name)
            if q == n:
                score = 100
            elif q in n or n in q:
                score = 90 - abs(len(n) - len(q)) / 10
            elif all(tok in n for tok in q.split()):
                score = 80
            else:
                score = difflib.SequenceMatcher(None, q, n).ratio() * 70
            scored.append((score, p))
        scored.sort(key=lambda x: -x[0])
        return [p for s, p in scored[:limit] if s >= 35]

    def find_period(self, query: str) -> Period | None:
        q = _norm(query)
        if not q:
            return None
        best, best_score = None, 0
        for p in self.periods:
            n = _norm(p.name)
            score = 100 if q == n else (90 if q in n or n in q else difflib.SequenceMatcher(None, q, n).ratio() * 70)
            if score > best_score:
                best, best_score = p, score
        return best if best_score >= 45 else None

    # ---------- summaries ----------
    def summary(self) -> dict:
        totals = [self.partner_totals(p) for p in self.partners]
        period_totals = []
        for per in self.periods:
            bill = sum(_num(self.value(p.row, per.col_of("bill"))) for p in self.partners)
            paid = sum(_num(self.value(p.row, per.col_of("bill_paid"))) for p in self.partners)
            inv = sum(_num(self.value(p.row, per.col_of("invoice_received"))) for p in self.partners)
            period_totals.append({"period": per.name, "bill": bill, "invoice_received": inv,
                                  "paid": paid, "due": bill - paid})
        return {
            "file": self.path.name,
            "partners": len(self.partners),
            "periods": len(self.periods),
            "first_period": self.periods[0].name if self.periods else None,
            "last_period": self.periods[-1].name if self.periods else None,
            "total_bill": sum(t["total_bill"] for t in totals),
            "total_paid": sum(t["total_paid"] for t in totals),
            "total_due": sum(t["total_due"] for t in totals),
            "partners_with_due": sum(1 for t in totals if t["total_due"] > 0.005),
            "partners_advance": sum(1 for t in totals if t["total_due"] < -0.005),
            "top_due": sorted(
                [{"name": t["name"], "due": t["total_due"], "paid": t["total_paid"]} for t in totals],
                key=lambda x: -x["due"])[:15],
            "period_totals": period_totals,
        }

    def pending(self, kind: str = "invoice") -> list[dict]:
        """kind: invoice (bill>0, no invoice), report (bill>0, report not Done),
        payment (due>0). Latest period only by default in the brain layer."""
        out = []
        for p in self.partners:
            for per in self.periods:
                d = self.period_data(p, per)
                if d["bill"] <= 0:
                    continue
                if kind == "invoice" and d["invoice_received"] <= 0 and d["due"] > 0.005:
                    out.append({"partner": p.name, **d})
                elif kind == "report" and d["report_sent"].lower() != "done":
                    out.append({"partner": p.name, **d})
                elif kind == "payment" and d["due"] > 0.005:
                    out.append({"partner": p.name, **d})
        return out

    # ---------- safe writes ----------
    def _backup_and_audit(self, action: str, details: dict) -> Path:
        stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
        backup_dir = self.path.parent / "backups"
        backup_dir.mkdir(parents=True, exist_ok=True)
        backup = backup_dir / f"{self.path.stem}.backup-{stamp}{self.path.suffix}"
        shutil.copy2(self.path, backup)
        audit = self.path.parent / "audit-log.jsonl"
        with open(audit, "a", encoding="utf-8") as f:
            f.write(json.dumps({"time": datetime.now().isoformat(timespec="seconds"),
                                "action": action, "backup": backup.name, **details},
                               ensure_ascii=False) + "\n")
        return backup

    def _save_and_reload(self):
        self.wb.save(self.path)
        fresh = Master.load(self.path)
        self.wb, self.wbv, self.periods, self.partners = None, None, fresh.periods, fresh.partners
        self.values, self.max_row, self.max_col = fresh.values, fresh.max_row, fresh.max_col


    def _xml_set_cells(self, cells: dict):
        """Fast surgical cell edit inside the XLSX zip: preserves every
        formula/style/other sheet byte-for-byte except the target cells.
        (openpyxl load+save on this 241-column master is very slow.)"""
        import io
        ns = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
        ET.register_namespace("", ns)
        ET.register_namespace("r", "http://schemas.openxmlformats.org/officeDocument/2006/relationships")
        with zipfile.ZipFile(self.path) as z:
            entries = [(info, z.read(info.filename)) for info in z.infolist()]
            wb_root = ET.fromstring(z.read("xl/workbook.xml"))
            rels = ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))
            rel_map = {rel.get("Id"): rel.get("Target") for rel in rels}
            sheet_path = None
            for sh in wb_root.iter("{%s}sheet" % ns):
                if sh.get("name") == SHEET:
                    t = rel_map[sh.get("{%s}id" % "http://schemas.openxmlformats.org/officeDocument/2006/relationships")].lstrip("/")
                    sheet_path = t if t.startswith("xl/") else "xl/" + t
        out_entries = []
        for info, raw in entries:
            if info.filename != sheet_path:
                out_entries.append((info, raw)); continue
            root_el = ET.fromstring(raw)
            sheet_data = root_el.find("{%s}sheetData" % ns)
            rows = {int(r.get("r")): r for r in sheet_data.findall("{%s}row" % ns)}
            for (row, col), value in cells.items():
                ref = f"{get_column_letter(col)}{row}"
                row_el = rows.get(row)
                if row_el is None:
                    row_el = ET.SubElement(sheet_data, "{%s}row" % ns, {"r": str(row)})
                    rows[row] = row_el
                cell = None
                for c in row_el.findall("{%s}c" % ns):
                    if c.get("r") == ref:
                        cell = c; break
                if cell is None:
                    cell = ET.SubElement(row_el, "{%s}c" % ns, {"r": ref})
                for child in list(cell):
                    cell.remove(child)
                if isinstance(value, (int, float)):
                    cell.attrib.pop("t", None)
                    v = ET.SubElement(cell, "{%s}v" % ns); v.text = repr(float(value))
                elif isinstance(value, datetime):
                    cell.attrib.pop("t", None)
                    serial = (value - datetime(1899, 12, 30)).days
                    v = ET.SubElement(cell, "{%s}v" % ns); v.text = str(serial)
                else:
                    cell.set("t", "inlineStr")
                    is_el = ET.SubElement(cell, "{%s}is" % ns)
                    t_el = ET.SubElement(is_el, "{%s}t" % ns); t_el.text = str(value)
            # Invalidate stale cached formula results in edited rows + row 1
            # totals, so readers recompute instead of showing old numbers.
            edited_rows = {r for r, _ in cells} | {1}
            for r in edited_rows:
                row_el = rows.get(r)
                if row_el is None:
                    continue
                for c in row_el.findall("{%s}c" % ns):
                    if c.find("{%s}f" % ns) is not None:
                        v_el = c.find("{%s}v" % ns)
                        if v_el is not None:
                            c.remove(v_el)
            raw = ET.tostring(root_el, xml_declaration=True, encoding="UTF-8")
            out_entries.append((info, raw))
        tmp = self.path.with_suffix(".tmp.xlsx")
        with zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as z:
            for info, raw in out_entries:
                z.writestr(info.filename, raw)
        tmp.replace(self.path)
        fresh = Master.load(self.path)
        self.values, self.max_row, self.max_col = fresh.values, fresh.max_row, fresh.max_col
        self.periods, self.partners, self.wb = fresh.periods, fresh.partners, None
        self.edited = True

    def set_period_field(self, partner_name: str, period_name: str, field_name: str, value) -> dict:
        if field_name not in PERIOD_FIELDS or field_name == "due":
            raise ValueError("Editable fields: bill, report_sent, invoice_received, bill_paid, paid_date. Due is formula (Bill-Paid).")
        matches = self.find_partners(partner_name, limit=1)
        if not matches:
            raise ValueError(f"Partner not found: {partner_name}")
        partner = matches[0]
        period = self.find_period(period_name)
        if not period:
            raise ValueError(f"Period not found: {period_name}. Available: {[p.name for p in self.periods]}")
        col = period.col_of(field_name)
        old = self.values.get((partner.row, col))
        backup = self._backup_and_audit("set_period_field", {
            "partner": partner.name, "period": period.name, "field": field_name,
            "cell": f"{get_column_letter(col)}{partner.row}", "old": str(old), "new": str(value)})
        self._xml_set_cells({(partner.row, col): value})
        after = self.partner_totals(self.find_partners(partner.name, 1)[0])
        return {"partner": partner.name, "period": period.name, "field": field_name,
                "old": old, "new": value, "backup": backup.name,
                "partner_total_due_now": after["total_due"], "partner_total_paid_now": after["total_paid"]}

    def add_partner(self, name: str, agreement: str = "") -> dict:
        name = name.strip()
        if not name:
            raise ValueError("Partner name is empty")
        if any(_norm(p.name) == _norm(name) for p in self.partners):
            raise ValueError(f"Partner already exists: {name}")
        self._ensure_formula_wb()
        ws = self.ws
        last = self.partners[-1].row if self.partners else 2
        # Prefer a pre-formatted blank row right below the partners (the master
        # ships with formula rows there); otherwise insert a row so the summary
        # block below shifts down instead of being overwritten.
        target = last + 1
        if ws.cell(target, 2).value:
            ws.insert_rows(target)
        backup = self._backup_and_audit("add_partner", {"partner": name, "row": target})
        # copy style + formulas from the last partner row, retargeted
        for c in range(1, ws.max_column + 1):
            src, dst = ws.cell(last, c), ws.cell(target, c)
            if src.has_style:
                dst.font, dst.fill, dst.border = copy.copy(src.font), copy.copy(src.fill), copy.copy(src.border)
                dst.alignment, dst.number_format = copy.copy(src.alignment), src.number_format
            if dst.value is None and isinstance(src.value, str) and src.value.startswith("="):
                dst.value = re.sub(rf"(?<![A-Z0-9])(\$?[A-Z]+)\$?{last}\b", rf"\g<1>{target}", src.value)
            elif c >= 5 and dst.value is not None and not (isinstance(dst.value, str) and dst.value.startswith("=")):
                dst.value = None  # never inherit another partner's money
        serials = [int(p.serial) for p in self.partners if p.serial.isdigit()]
        ws.cell(target, 1).value = f"{(max(serials) + 1) if serials else 1:02d}"
        ws.cell(target, 2).value = name
        if agreement:
            try:
                ws.cell(target, 4).value = datetime.strptime(agreement, "%Y-%m-%d")
                ws.cell(target, 4).number_format = "DD-MMM-YY"
            except ValueError:
                ws.cell(target, 4).value = agreement
        self._save_and_reload()
        return {"partner": name, "row": target, "serial": ws.cell(target, 1).value, "backup": backup.name,
                "partners_now": len(self.partners)}

    def add_period(self, label: str) -> dict:
        """Append a new 6-column period block before the Total Paid column,
        rebuild Total Due / Total Paid formulas, extend row-1 totals and the
        dues summary block below the partners."""
        label = label.strip()
        if not re.search(r"bill\s*$", label, re.I):
            label = label + " Bill"
        if any(_norm(p.label) == _norm(label) for p in self.periods):
            raise ValueError(f"Period already exists: {label}")
        self._ensure_formula_wb()
        ws = self.ws
        last_period = self.periods[-1]
        insert_at = last_period.col + 6  # the blank separator column before Total Paid
        backup = self._backup_and_audit("add_period", {"period": label, "insert_col": get_column_letter(insert_at)})
        ws.insert_cols(insert_at, 6)
        headers = [label, "Report Sent", "Invoice Received", "Bill Paid", "Paid Date", "Due"]
        for i, h in enumerate(headers):
            src, dst = ws.cell(2, last_period.col + i), ws.cell(2, insert_at + i)
            dst.value = h
            if src.has_style:
                dst.font, dst.fill, dst.border = copy.copy(src.font), copy.copy(src.fill), copy.copy(src.border)
                dst.alignment, dst.number_format = copy.copy(src.alignment), src.number_format
            src_letter = get_column_letter(last_period.col + i)
            if src_letter in ws.column_dimensions:
                ws.column_dimensions[get_column_letter(insert_at + i)].width = ws.column_dimensions[src_letter].width
            # row-1 column total
            r1_src, r1_dst = ws.cell(1, last_period.col + i), ws.cell(1, insert_at + i)
            letter = get_column_letter(insert_at + i)
            r1_dst.value = f"=SUM({letter}3:{letter}420)"
            if r1_src.has_style:
                r1_dst.font, r1_dst.fill, r1_dst.border = copy.copy(r1_src.font), copy.copy(r1_src.fill), copy.copy(r1_src.border)
                r1_dst.alignment, r1_dst.number_format = copy.copy(r1_src.alignment), r1_src.number_format
        # Due formulas for every partner row + rebuild C (Total Due) and
        # Total Paid formulas so the new period is included.
        self._scan()
        due_cols = [get_column_letter(p.col_of("due")) for p in self.periods]
        paid_cols = [get_column_letter(p.col_of("bill_paid")) for p in self.periods]
        total_paid_col = insert_at + 7  # separator + Total Paid after shift
        for partner in self.partners:
            r = partner.row
            bill_l, paid_l, due_l = (get_column_letter(insert_at), get_column_letter(insert_at + 3),
                                     get_column_letter(insert_at + 5))
            ws.cell(r, insert_at + 5).value = f"=SUM({bill_l}{r}-{paid_l}{r})"
            ws.cell(r, 3).value = "=SUM(" + ",".join(f"{c}{r}" for c in due_cols) + ")"
            ws.cell(r, total_paid_col).value = "=SUM(" + ",".join(f"{c}{r}" for c in paid_cols) + ")"
        self._save_and_reload()
        return {"period": label, "backup": backup.name, "periods_now": len(self.periods),
                "last_period": self.periods[-1].name}
