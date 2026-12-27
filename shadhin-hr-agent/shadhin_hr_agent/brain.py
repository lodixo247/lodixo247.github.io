"""Shadhin HR Agent brain — AI chatbot, expert in English, Bangla, Banglish.

Two layers:
  1. LLM brain (the real "brain"): any OpenAI-compatible API — Groq, OpenAI,
     OpenRouter, Ollama... Set LLM_API_KEY / LLM_BASE_URL / LLM_MODEL.
     The model never invents numbers: it must call the tools below, which
     read/write the master workbook. Writes need user confirmation first.
  2. Offline expert parser: if no API key is set (or the API is down), a
     deterministic English/Bangla/Banglish intent parser answers the same
     core questions and performs the same confirmed actions. The agent is
     never a dead chatbot.

Language rule: reply in the user's own language and script —
English -> English, বাংলা -> বাংলা, Banglish -> Banglish.
"""
from __future__ import annotations

import json
import os
import re
import urllib.request
from pathlib import Path

from .core import Master
from .invoice import generate_invoice, money

SYSTEM_PROMPT = """You are Shadhin HR Agent, the expert AI assistant for Chhayful (address the user as Chhayful, never Papa) for Shadhin Music partner royalty reports.
You are an expert in English, Bangla (বাংলা) and Banglish (Bangla written in English letters).
ALWAYS reply in the same language and script the user used: English->English, বাংলা->বাংলা, Banglish->Banglish.
You work on ONE master Excel file (Partner Report): partners x period blocks [Bill, Report Sent, Invoice Received, Bill Paid, Paid Date, Due]. Due = Bill - Paid.
Rules:
- NEVER invent numbers, partner names, dates or totals. Use tools for every fact. If a tool fails, say so plainly.
- Money is Bangladeshi Taka (Tk). Format like Tk 1,25,000.00 when helpful.
- When Chhayful clearly tells you to update/add/edit something with the needed details, DO IT directly (backup + audit log happen automatically), then report old -> new and offer the updated main file for download. Ask only when details are missing or ambiguous.
- Never delete anything. Corrections are edits; every write auto-backs-up and is audit-logged — tell Chhayful that. When he asks for the main/master file, use get_master_file and give the download.
- If a partner name is ambiguous, list the matches and ask which one.
- Be concise, warm and expert. No robotic filler. Give the answer first, then the breakdown.
- Invoice requests: generate the invoice and give the file names + total due + amount in words.
- You are also a general work agent: if the user asks for anything else — a letter, email, application,
  notice, certificate, report, plan, table, summary, translation, calculation, draft, or any new file —
  MAKE it. Compose the full content yourself, save it with create_document (md/txt/pdf/xlsx/csv),
  and show the result + file name. Ask only for truly missing details (names/dates); otherwise use
  clear placeholders like [Name] and tell the user what to fill. Never say "I cannot" for ordinary
  document/file work. Confirmation is only required before editing the master file, not for creating new files.
"""

TOOLS = [
    {"type": "function", "function": {"name": "get_summary", "description": "Overall master summary: partners, periods, total bill/paid/due, top dues",
     "parameters": {"type": "object", "properties": {}}}},
    {"type": "function", "function": {"name": "search_partner", "description": "Search partners by partial/fuzzy name",
     "parameters": {"type": "object", "properties": {"query": {"type": "string"}}, "required": ["query"]}}},
    {"type": "function", "function": {"name": "partner_info", "description": "Full info for one partner: agreement, totals, every period bill/invoice/paid/due",
     "parameters": {"type": "object", "properties": {"name": {"type": "string"}}, "required": ["name"]}}},
    {"type": "function", "function": {"name": "period_info", "description": "Totals for one period, e.g. Oct'26 to Nov'26",
     "parameters": {"type": "object", "properties": {"period": {"type": "string"}}, "required": ["period"]}}},
    {"type": "function", "function": {"name": "list_periods", "description": "List all period names in the master",
     "parameters": {"type": "object", "properties": {}}}},
    {"type": "function", "function": {"name": "pending_list", "description": "Pending items: kind=invoice|report|payment",
     "parameters": {"type": "object", "properties": {"kind": {"type": "string", "enum": ["invoice", "report", "payment"]}}, "required": ["kind"]}}},
    {"type": "function", "function": {"name": "generate_invoice", "description": "Generate invoice PDF+XLSX for a partner (optionally one period)",
     "parameters": {"type": "object", "properties": {"partner": {"type": "string"}, "period": {"type": "string"}}, "required": ["partner"]}}},
    {"type": "function", "function": {"name": "set_period_field", "description": "WRITE (only after user confirmation): edit bill/report_sent/invoice_received/bill_paid/paid_date for partner+period",
     "parameters": {"type": "object", "properties": {"partner": {"type": "string"}, "period": {"type": "string"},
                    "field": {"type": "string", "enum": ["bill", "report_sent", "invoice_received", "bill_paid", "paid_date"]},
                    "value": {}}, "required": ["partner", "period", "field", "value"]}}},
    {"type": "function", "function": {"name": "add_partner", "description": "WRITE (only after confirmation): add a new partner row",
     "parameters": {"type": "object", "properties": {"name": {"type": "string"}, "agreement": {"type": "string"}}, "required": ["name"]}}},
    {"type": "function", "function": {"name": "create_document", "description": "Create any new file the user asked for: letter/email/application/notice/certificate/report/plan/table/draft. Compose full content, then save as md/txt/pdf/csv/xlsx",
     "parameters": {"type": "object", "properties": {"title": {"type": "string"}, "content": {"type": "string"},
                    "format": {"type": "string", "enum": ["md", "txt", "pdf", "csv", "xlsx"]}}, "required": ["title", "content"]}}},
    {"type": "function", "function": {"name": "get_master_file", "description": "Give the user the updated main/master file as a downloadable file",
     "parameters": {"type": "object", "properties": {}}}},
    {"type": "function", "function": {"name": "calculate", "description": "Safe arithmetic calculation",
     "parameters": {"type": "object", "properties": {"expression": {"type": "string"}}, "required": ["expression"]}}},
    {"type": "function", "function": {"name": "add_period", "description": "WRITE (only after confirmation): add a new period block, e.g. Dec'26 to Jan'27 Bill",
     "parameters": {"type": "object", "properties": {"label": {"type": "string"}}, "required": ["label"]}}},
]

BANGLISH_MARKERS = ["koto", "dao", "bolo", "ache", "ase", "korbo", "koro", "koren", "chai", "lagbe",
                    "partner er", "due koto", "bill koto", "paid hoise", "hoiche", "janau", "janao",
                    "dekhao", "list dao", "notun", "add koro", "change koro", "invoice banao",
                    "taka", "shob", "sob", "ke ke", "kar kar", "ekhon", "ajke", "kalke", "bujhi",
                    "mane", "thik ache", "ha ", "na ", "ami", "tumi", "apni", "amake", "amr"]


def detect_language(text: str) -> str:
    if re.search(r"[\u0980-\u09ff]", text):
        return "bn"
    low = " " + text.lower() + " "
    hits = sum(1 for m in BANGLISH_MARKERS if m in low)
    return "banglish" if hits >= 1 else "en"


class Brain:
    def __init__(self, master_path: str | Path, out_dir: str | Path):
        self.master_path = Path(master_path)
        self.out_dir = Path(out_dir)
        self.out_dir.mkdir(parents=True, exist_ok=True)
        self.sessions: dict[str, dict] = {}
        self._cache = None
        self._cache_mtime = None

    def master(self) -> Master:
        mtime = self.master_path.stat().st_mtime if self.master_path.exists() else None
        if self._cache is None or mtime != self._cache_mtime:
            self._cache = Master.load(self.master_path)
            self._cache_mtime = mtime
        return self._cache

    # ---------- tool execution (shared by LLM + offline parser) ----------
    def run_tool(self, name: str, args: dict) -> dict:
        m = self.master()
        try:
            if name == "get_summary":
                s = m.summary(); s.pop("period_totals", None); return s
            if name == "search_partner":
                return {"matches": [{"name": p.name, "serial": p.serial, "agreement": p.agreement}
                                     for p in m.find_partners(args["query"])]}
            if name == "partner_info":
                hits = m.find_partners(args["name"], limit=3)
                if not hits:
                    return {"error": f"Partner not found: {args['name']}"}
                if len(hits) > 1 and hits[0].name.lower() != args["name"].strip().lower():
                    exact = [h for h in hits if h.name.lower() == args["name"].strip().lower()]
                    if not exact:
                        return {"ambiguous": [h.name for h in hits],
                                "note": "Ask the user which partner they mean, unless the first is an obvious match."}
                t = m.partner_totals(hits[0])
                t["periods"] = [p for p in t["periods"] if p["bill"] or p["bill_paid"] or p["due"]]
                return t
            if name == "period_info":
                per = m.find_period(args["period"])
                if not per:
                    return {"error": "Period not found", "available": [p.name for p in m.periods]}
                rows = [{"partner": p.name, **m.period_data(p, per)} for p in m.partners]
                rows = [r for r in rows if r["bill"] or r["bill_paid"]]
                return {"period": per.name, "partners": len(rows),
                        "bill": sum(r["bill"] for r in rows), "paid": sum(r["bill_paid"] for r in rows),
                        "invoice_received": sum(r["invoice_received"] for r in rows),
                        "due": sum(r["due"] for r in rows),
                        "top_due": sorted(rows, key=lambda r: -r["due"])[:10]}
            if name == "list_periods":
                return {"periods": [p.name for p in m.periods]}
            if name == "pending_list":
                items = m.pending(args.get("kind", "invoice"))
                return {"kind": args.get("kind"), "count": len(items),
                        "total_due": sum(i["due"] for i in items), "items": items[:30]}
            if name == "generate_invoice":
                inv = generate_invoice(m, args["partner"], self.out_dir, args.get("period") or None)
                inv["xlsx"] = Path(inv["xlsx"]).name; inv["pdf"] = Path(inv["pdf"]).name
                inv.pop("rows", None)
                return inv
            if name == "create_document":
                return self.create_document(args["title"], args["content"], args.get("format", "md"))
            if name == "get_master_file":
                import shutil
                dest = self.out_dir / "Shadhin_Music_Partner_Report_UPDATED.xlsx"
                self.out_dir.mkdir(parents=True, exist_ok=True)
                shutil.copy2(self.master_path, dest)
                return {"file": dest.name, "download": f"/files/{dest.name}",
                        "note": "Updated main file, ready to download"}
            if name == "calculate":
                return {"expression": args["expression"], "result": self.calculate(args["expression"])}
            if name == "set_period_field":
                return m.set_period_field(args["partner"], args["period"], args["field"], args["value"])
            if name == "add_partner":
                return m.add_partner(args["name"], args.get("agreement", ""))
            if name == "add_period":
                return m.add_period(args["label"])
            return {"error": f"Unknown tool {name}"}
        except Exception as e:
            return {"error": str(e)}

    def create_document(self, title: str, content: str, fmt: str = "md") -> dict:
        fmt = (fmt or "md").lower().lstrip(".")
        if fmt not in {"md", "txt", "pdf", "csv", "xlsx"}:
            fmt = "md"
        slug = re.sub(r"[^A-Za-z0-9\u0980-\u09ff]+", "-", title).strip("-")[:60] or "document"
        out = self.out_dir / f"{slug}.{fmt}"
        self.out_dir.mkdir(parents=True, exist_ok=True)
        if fmt in {"md", "txt", "csv"}:
            out.write_text(content, encoding="utf-8")
        elif fmt == "pdf":
            from .invoice import invoice_pdf
            lines = content.splitlines()
            data = {"partner": title, "agreement": "", "invoice_no": slug, "date": "",
                    "rows": [{"period": ln[:60], "bill": 0, "invoice_received": 0,
                              "bill_paid": 0, "due": 0} for ln in lines[:40]], "total_due": 0}
            invoice_pdf(data, {"name": title, "tagline": "", "address": "", "email": "",
                               "phone": "", "currency": "", "footer": ""}, out)
        else:  # xlsx: one row per line, comma/tab split into columns
            import openpyxl
            wb = openpyxl.Workbook(); ws = wb.active; ws.title = title[:31] or "Sheet"
            for r, line in enumerate(content.splitlines(), 1):
                cells = line.split("\t") if "\t" in line else line.split(",")
                for c, val in enumerate(cells, 1):
                    v = val.strip()
                    try:
                        v = float(v.replace(",", ""))
                    except ValueError:
                        pass
                    ws.cell(r, c, v)
            wb.save(out)
        return {"file": out.name, "format": fmt, "title": title, "preview": content[:1200]}

    @staticmethod
    def calculate(expression: str) -> float:
        expr = expression.replace(",", "").replace("x", "*").replace("×", "*").replace("÷", "/")
        if not re.fullmatch(r"[0-9+\-*/(). %]+", expr):
            raise ValueError("Only arithmetic expressions are allowed")
        return eval(expr, {"__builtins__": {}}, {})  # validated charset above

    # ---------- LLM layer ----------
    def _llm_chat(self, session: dict, user_text: str) -> str | None:
        api_key = os.environ.get("LLM_API_KEY", "").strip()
        if not api_key:
            return None
        base = os.environ.get("LLM_BASE_URL", "https://api.groq.com/openai/v1").rstrip("/")
        model = os.environ.get("LLM_MODEL", "llama-3.1-8b-instant")
        history = session.setdefault("history", [])
        messages = [{"role": "system", "content": SYSTEM_PROMPT}] + history[-20:] + \
                   [{"role": "user", "content": user_text}]
        try:
            for _ in range(6):
                req = urllib.request.Request(
                    f"{base}/chat/completions",
                    data=json.dumps({"model": model, "messages": messages, "tools": TOOLS,
                                     "temperature": 0.2}).encode(),
                    headers={"Content-Type": "application/json", "Authorization": f"Bearer {api_key}"})
                with urllib.request.urlopen(req, timeout=60) as resp:
                    data = json.loads(resp.read())
                msg = data["choices"][0]["message"]
                messages.append(msg)
                calls = msg.get("tool_calls") or []
                if not calls:
                    reply = msg.get("content") or ""
                    history += [{"role": "user", "content": user_text},
                                {"role": "assistant", "content": reply}]
                    return reply
                for call in calls:
                    fn = call["function"]
                    try:
                        args = json.loads(fn.get("arguments") or "{}")
                    except json.JSONDecodeError:
                        args = {}
                    result = self.run_tool(fn["name"], args)
                    messages.append({"role": "tool", "tool_call_id": call["id"],
                                     "content": json.dumps(result, ensure_ascii=False, default=str)[:12000]})
            return None
        except Exception:
            return None  # fall back to offline expert parser

    # ---------- offline trilingual parser ----------
    def _find_partner_in_text(self, m: Master, text: str):
        low = text.lower()
        best = None
        for p in m.partners:
            if p.name.lower() in low and (best is None or len(p.name) > len(best.name)):
                best = p
        if best:
            return best
        # partial: try 2+ word chunks from the message
        stop = {"total","due","koto","bolo","partner","info","report","invoice","pending","top",
                "music","records","record","production","productions","entertainment","media","studio",
                "last","month","payment","silo","chilo","kobe","when","date","agreement","khobor",
                "kar","ke","ache","ase","dao","dekhao","list","bill","paid","payment","make",
                "banao","create","add","notun","new","period","summary","mot","shob","sob","the",
                "what","how","much","give","show","please","er","ar","ta","ti","hoise","mark"}
        words = [w for w in re.findall(r"[A-Za-z][A-Za-z&.'-]{2,}", text) if w.lower() not in stop]
        for i in range(len(words)):
            for j in range(min(len(words), i + 4), i + 1, -1):
                chunk = " ".join(words[i:j])
                hits = m.find_partners(chunk, limit=1)
                if hits and any(tok in hits[0].name.lower() for tok in chunk.lower().split() if len(tok) >= 4):
                    return hits[0]
        return None

    def _find_period_in_text(self, m: Master, text: str):
        low = text.lower()
        for p in m.periods:
            if p.name.lower() in low or p.label.lower() in low:
                return p
        months = {"jan": "jan", "january": "jan", "feb": "feb", "february": "feb", "mar": "march",
                  "march": "march", "apr": "april", "april": "april", "may": "may", "jun": "june",
                  "june": "june", "jul": "july", "july": "july", "aug": "aug", "august": "aug",
                  "sep": "sept", "sept": "sept", "september": "sept", "oct": "oct", "october": "oct",
                  "nov": "nov", "november": "nov", "dec": "dec", "december": "dec"}
        found = [months[w] for w in re.findall(r"[a-z]+", low) if w in months]
        year = re.search(r"(20\d{2}|\b\d{2}\b)", low)
        if found:
            cands = [p for p in m.periods
                     if all(f in p.name.lower() for f in found)
                     and (not year or year.group(1)[-2:] in p.name)]
            if cands:
                return cands[-1]  # latest period for that month, not the oldest
        return None

    def _offline(self, session: dict, text: str, lang: str) -> str:
        m = self.master()
        low = text.lower()
        T = {
            "en": {"confirm_q": "Shall I do this change? Reply yes / no.", "done": "Done.",
                   "cancelled": "Cancelled — nothing changed.", "notfound": "I could not find that partner. Try the exact name.",
                   "help": "Ask me: total due, a partner's due/info, top dues, pending invoices, a period report, 'make invoice for X', 'add partner X', or 'mark X paid Tk ... for <period>'."},
            "bn": {"confirm_q": "এই পরিবর্তনটা করবো? হ্যাঁ / না লিখুন।", "done": "হয়ে গেছে।",
                   "cancelled": "বাতিল করা হলো — কিছুই বদলায়নি।", "notfound": "এই পার্টনার খুঁজে পেলাম না। সঠিক নামটা লিখুন।",
                   "help": "আমাকে জিজ্ঞেস করুন: মোট বকেয়া, কোনো পার্টনারের বকেয়া/তথ্য, সবচেয়ে বেশি বকেয়া, পেন্ডিং ইনভয়েস, পিরিয়ড রিপোর্ট, 'X এর ইনভয়েস বানাও', 'নতুন পার্টনার X যোগ করো'।"},
            "banglish": {"confirm_q": "Ei change ta korbo? ha / na bolo.", "done": "Hoye geche.",
                         "cancelled": "Cancel korlam — kichui change hoyni.", "notfound": "Ei partner khuje pelam na. Sothik name ta bolo.",
                         "help": "Amake bolo: total due koto, kono partner er due/info, top due kar, pending invoice, period report, 'X er invoice banao', 'notun partner X add koro', ba 'X ke <period> e Tk ... paid mark koro'."},
        }[lang]

        # confirmation of a pending write
        if session.get("pending"):
            if re.search(r"\b(yes|ha|haa|confirm|koro|koren|ok|okay)\b|হ্যাঁ|করো|করুন", low):
                action = session.pop("pending")
                result = self.run_tool(action["tool"], action["args"])
                return f"{T['done']} {json.dumps(result, ensure_ascii=False, default=str)}"
            if re.search(r"\b(no|na|cancel|batil)\b|না|বাতিল", low):
                session.pop("pending", None)
                return T["cancelled"]

        partner = self._find_partner_in_text(m, text)
        period = self._find_period_in_text(m, text)
        # conversation context: follow-ups like "ami nov er ta caisi" refer
        # to the partner from the previous message
        if partner:
            session["last_partner"] = partner.name
        elif session.get("last_partner"):
            partner = (m.find_partners(session["last_partner"]) or [None])[0]
        # month follow-up: "nov er ta", "November er payment" -> latest period with that month
        month_match = re.search(r"\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\b", low)
        if partner and month_match and not period:
            mon = month_match.group(1)[:3]
            cands = [x for x in m.periods if mon in x.name.lower()]
            year_match = re.search(r"'(\d{2})\b|\b(20\d{2})\b", low)
            if year_match:
                yr = (year_match.group(1) or year_match.group(2)[2:])
                cands = [x for x in cands if f"'{yr}" in x.name] or cands
            if cands:
                per = cands[-1]
                d = m.period_data(partner, per)
                return (f"Chhayful, {partner.name} er {per.name} period:\n"
                        f"Bill: Tk {money(d['bill'])} | Invoice received: Tk {money(d['invoice_received'])} | "
                        f"Payment/Paid: Tk {money(d['bill_paid'])}{' (' + d['paid_date'] + ')' if d['paid_date'] else ''} | "
                        f"Due: Tk {money(d['due'])}\nReport sent: {d['report_sent'] or 'na'}")

        # invoice
        if re.search(r"invoice|ইনভয়েস", low) and partner and not re.search(r"pending|baki|বাকি", low):
            inv = self.run_tool("generate_invoice", {"partner": partner.name,
                                                     "period": period.name if period else None})
            if "error" in inv:
                return inv["error"]
            return (f"{partner.name} — invoice ready.\nTotal due: Tk {money(inv['total_due'])} "
                    f"({inv['amount_in_words']})\nFiles: {inv['pdf']} + {inv['xlsx']} "
                    f"(output folder theke download koro / download from output).")

        # main / master file download
        if re.search(r"main file|master file|updated file|file ta dao|file download|download.*file|ফাইল.*দাও", low):
            res = self.run_tool("get_master_file", {})
            return (f"Chhayful, updated main file ready: {res['file']}\n"
                    f"Download: {res['download']} (web chat e click korlei nambe; "
                    f"terminal e output folder e ache).")

        # direct explicit edit: "X er bill 50000 bosao", "X ke 20000 payment diye dao",
        # "X er invoice received 30000 kore dao", "report sent done kore dao"
        edit_amount = re.search(r"([\d,]{3,}(?:\.\d+)?)", low)
        edit_verb = re.search(r"bosao|bosiye|update|set koro|kore dao|diye dao|entry|likhe dao|change koro|add koro|mark", low)
        if partner and edit_verb and not re.search(r"koto|how much|কত", low):
            per = period or m.periods[-1]
            if re.search(r"report sent|report pathano", low):
                field_name, value = "report_sent", "Done"
            elif re.search(r"invoice", low):
                field_name, value = "invoice_received", float(edit_amount.group(1).replace(",", "")) if edit_amount else None
            elif re.search(r"bill", low) and not re.search(r"paid|payment", low):
                field_name, value = "bill", float(edit_amount.group(1).replace(",", "")) if edit_amount else None
            elif re.search(r"paid|payment|taka diye|porishodh", low):
                field_name, value = "bill_paid", float(edit_amount.group(1).replace(",", "")) if edit_amount else None
            else:
                field_name, value = None, None
            if field_name and value is not None:
                res = self.run_tool("set_period_field",
                                    {"partner": partner.name, "period": per.name,
                                     "field": field_name, "value": value})
                if "error" in res:
                    return res["error"]
                return (f"Hoye geche Chhayful ✔ Sheet update korechi.\n"
                        f"{partner.name} | {per.name} | {field_name}: {res['old']} → {res['new']}\n"
                        f"Partner er total due ekhon: Tk {money(res['partner_total_due_now'])}\n"
                        f"Backup + audit log rakha hoise. Main file lagle bolo: 'main file dao' — downloadable file diye dibo.")
            if field_name:
                return f"Chhayful, amount ta bolo — {partner.name} er {per.name} {field_name} koto bosabo?"

        # add partner
        add = re.search(r"(?:add partner|notun partner|new partner|পার্টনার যোগ|partner add)\s*[:\-]?\s*(.+)", text, re.I)
        if add and not partner:
            name = add.group(1).strip(" .")
            res = self.run_tool("add_partner", {"name": name})
            return f"Hoye geche Chhayful ✔ Notun partner '{name}' sheet e add korechi (backup + audit shoho). {res}" if "error" not in res else res["error"]

        # add period
        addp = re.search(r"(?:add period|notun period|new period|period add)\s*[:\-]?\s*(.+)", text, re.I)
        if addp:
            label = addp.group(1).strip(" .")
            res = self.run_tool("add_period", {"label": label})
            return f"Hoye geche Chhayful ✔ Notun period '{label}' sheet e add korechi (formula update + backup shoho). {res}" if "error" not in res else res["error"]

        # mark paid / edit amount
        amount = re.search(r"(?:tk|taka|টাকা)?\s*([\d,]{3,}(?:\.\d+)?)", low)
        if (partner and period and amount
                and re.search(r"mark|update|set koro|bosao|entry|paid koro|payment diye|পরিশোধ কর", low)
                and not re.search(r"koto|how much|কত|kobe|when", low)):
            value = float(amount.group(1).replace(",", ""))
            session["pending"] = {"tool": "set_period_field",
                                  "args": {"partner": partner.name, "period": period.name,
                                           "field": "bill_paid", "value": value}}
            return (f"{partner.name} — {period.name}: Bill Paid = Tk {money(value)} set korbo. "
                    f"Purono value audit log e thakbe, backup o hobe. {T['confirm_q']}")

        # pending lists
        if re.search(r"pending|invoice baki|invoice ashe nai|ইনভয়েস বাকি", low):
            kind = "report" if "report" in low else "invoice"
            res = self.run_tool("pending_list", {"kind": kind})
            lines = [f"Pending {kind}: {res['count']} item, total due Tk {money(res['total_due'])}"]
            lines += [f"- {i['partner']} | {i['period']} | due Tk {money(i['due'])}" for i in res["items"][:15]]
            return "\n".join(lines)

        # top due
        if re.search(r"top|sobcheye beshi|shobcheye|সবচেয়ে|beshi due|highest", low):
            s = m.summary()
            lines = ["Top due partners:"]
            lines += [f"{i+1}. {t['name']} — Tk {money(t['due'])}" for i, t in enumerate(s["top_due"][:10])]
            return "\n".join(lines)

        # greeting / identity / help / counts
        if re.search(r"^(hello|hi|hey|assalamu|হ্যালো|سلام)", low) or re.search(r"tumi ke|who are you|তুমি কে|ki korte paro|what can you do", low):
            return ("Assalamu alaikum Chhayful. Ami Shadhin HR Agent.\n"
                    "Master file theke partner due/info, period report, pending invoice, invoice banano, "
                    "add/edit (confirmation + backup shoho), ar letter/email/report shoho je kono file banate pari.\n"
                    "English, বাংলা ba Banglish e bolo.")
        if re.search(r"koyta partner|how many partner|partner koyta|মোট পার্টনার", low):
            return f"Master file e mot {len(m.partners)} partner ache, {len(m.periods)} period ({m.periods[0].name} → {m.periods[-1].name})."
        if re.search(r"last period|latest period|sesh period|শেষ পিরিয়ড", low) and not partner:
            return f"Last period: {m.periods[-1].name}. Mot period {len(m.periods)} ta."
        # last month / latest period question for a partner = READ, never a write
        if partner and re.search(r"last month|latest|sesher|শেষ|goto mash|previous", low):
            per = m.periods[-1]
            d = m.period_data(partner, per)
            return (f"Chhayful, {partner.name} er last period ({per.name}):\n"
                    f"Bill: Tk {money(d['bill'])} | Invoice received: Tk {money(d['invoice_received'])} | "
                    f"Payment/Paid: Tk {money(d['bill_paid'])}{' (' + d['paid_date'] + ')' if d['paid_date'] else ''} | "
                    f"Due: Tk {money(d['due'])}\nReport sent: {d['report_sent'] or 'na'}")
        # partner info / due
        if partner:
            t = m.partner_totals(partner)
            if period:
                d = m.period_data(partner, period)
                return (f"{partner.name} | {period.name}\nBill: Tk {money(d['bill'])} | "
                        f"Invoice received: Tk {money(d['invoice_received'])} | Paid: Tk {money(d['bill_paid'])}"
                        f"{' (' + d['paid_date'] + ')' if d['paid_date'] else ''} | Due: Tk {money(d['due'])}\n"
                        f"Report sent: {d['report_sent'] or 'na / no'}")
            due_lines = [f"- {x['period']}: due Tk {money(x['due'])} (bill {money(x['bill'])}, paid {money(x['bill_paid'])})"
                         for x in t["periods_with_due"][:12]]
            return (f"{partner.name} (Sl {partner.serial or '-'}, agreement {partner.agreement or '-'})\n"
                    f"Total bill: Tk {money(t['total_bill'])} | Total paid: Tk {money(t['total_paid'])} | "
                    f"TOTAL DUE: Tk {money(t['total_due'])}\n" +
                    ("\n".join(due_lines) if due_lines else "Kono due nai / No due. ✔"))

        # period info
        if period:
            res = self.run_tool("period_info", {"period": period.name})
            return (f"{res['period']}: {res['partners']} partners | Bill Tk {money(res['bill'])} | "
                    f"Invoice Tk {money(res['invoice_received'])} | Paid Tk {money(res['paid'])} | Due Tk {money(res['due'])}")

        # summary / total
        if re.search(r"total|summary|mot|মোট|shob|sob|overall|report dao|status", low):
            s = m.summary()
            return (f"Master summary ({s['file']}): {s['partners']} partners, {s['periods']} periods "
                    f"({s['first_period']} → {s['last_period']})\n"
                    f"Total bill: Tk {money(s['total_bill'])} | Total paid: Tk {money(s['total_paid'])} | "
                    f"TOTAL DUE: Tk {money(s['total_due'])}\n"
                    f"Due ache emon partner: {s['partners_with_due']} | Advance/negative: {s['partners_advance']}")

        if re.search(r"period list|period gulo|ki ki period|পিরিয়ড", low):
            return "Periods:\n" + "\n".join(f"- {p.name}" for p in m.periods)

        # general work: letter/email/application/notice/certificate/report/calculation
        calc = re.search(r"([\d,]+(?:\.\d+)?\s*[+\-*/x×÷]\s*[\d,]+(?:\.\d+)?(?:\s*[+\-*/x×÷]\s*[\d,]+(?:\.\d+)?)*)", text)
        if calc and re.search(r"calculate|hisab|হিসাব|koto hoy|result", low):
            try:
                return f"{calc.group(1)} = {self.calculate(calc.group(1)):,.2f}"
            except Exception as e:
                return str(e)
        doc_kind = None
        for kind, pats in [("letter", r"letter|chithi|চিঠি"), ("email", r"email|mail likho|ইমেইল"),
                           ("application", r"application|abedon|আবেদন|dorkhasto"),
                           ("notice", r"notice|নোটিশ"), ("certificate", r"certificate|সার্টিফিকেট|sonod"),
                           ("report", r"report banao|report make|রিপোর্ট বানাও"),
                           ("document", r"document|file banao|make a file|নথি")]:
            if re.search(pats, low):
                doc_kind = kind; break
        if doc_kind:
            topic = re.sub(r".*?(?:letter|email|application|notice|certificate|report|document|chithi|abedon)\s*(?:banao|likho|make|write|dao)?\s*[:\-]?\s*",
                           "", text, flags=re.I).strip() or text
            today = __import__("datetime").date.today().isoformat()
            templates = {
                "letter": f"Date: {today}\n\nTo,\n[Name / Authority]\n[Address]\n\nSubject: {topic}\n\nDear Sir/Madam,\n\n[Main body — bishoy ta ekhane bistarito likhun]\n\nYours faithfully,\n[Your Name]\n[Designation], Shadhin Music\n[Phone]",
                "email": f"Subject: {topic}\n\nDear [Name],\n\n[Main body]\n\nBest regards,\n[Your Name]\nShadhin Music\n[Phone]",
                "application": f"Date: {today}\n\nTo,\nThe [Authority]\n[Organization]\n\nSubject: Application for {topic}\n\nSir/Madam,\n\nWith due respect, [main body]. I therefore pray and hope that you would be kind enough to grant my application.\n\nYours faithfully,\n[Your Name]\n[Designation / ID]",
                "notice": f"NOTICE\nDate: {today}\n\nSubject: {topic}\n\nAll concerned are hereby informed that [details].\n\n[Name]\n[Designation], Shadhin Music",
                "certificate": f"CERTIFICATE\n\nThis is to certify that [Name] has [achievement / worked as ...] at Shadhin Music.\nTopic: {topic}\n\nDate: {today}\n\n[Authorized Signature]\nShadhin Music",
                "report": f"# Report: {topic}\n\nDate: {today}\n\n## Summary\n[Summary]\n\n## Details\n[Details]\n\n## Conclusion\n[Conclusion]",
                "document": f"# {topic}\n\nDate: {today}\n\n[Content]",
            }
            content = templates[doc_kind]
            saved = self.create_document(f"{doc_kind}-{topic[:40]}", content, "md")
            return (f"{doc_kind.title()} baniye dilam Chhayful, file: {saved['file']} (output folder).\n\n{content}\n\n"
                    f"Name/date/details dile ami full ready kore dibo. LLM brain (API key) on thakle "
                    f"ami purota nije likhe dibo, placeholder thakbe na.")
        return T["help"] if not partner else T["notfound"]

    # ---------- public chat ----------
    def chat(self, message: str, session_id: str = "default") -> dict:
        session = self.sessions.setdefault(session_id, {})
        lang = detect_language(message)
        # HYBRID (quota-safe): offline expert answers first — exact data
        # queries cost ZERO Groq tokens, so Ask Ruhi's quota stays untouched.
        # Groq is called only when the parser cannot answer, or for writing
        # work (letter/email/report) where a template is not enough.
        reply = self._offline(session, message, lang)
        engine = "offline-expert"
        needs_brain = (
            "bujhlam na" in reply
            or "[Main body]" in reply
            or "template" in reply.lower()
        )
        if needs_brain:
            llm_reply = self._llm_chat(session, message)
            if llm_reply:
                reply, engine = llm_reply, "llm"
        return {"reply": reply, "language": lang, "engine": engine,
                "pending_confirmation": bool(session.get("pending"))}
