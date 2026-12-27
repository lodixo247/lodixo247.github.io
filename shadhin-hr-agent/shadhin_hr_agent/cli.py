"""CLI: python -m shadhin_hr_agent [chat|serve|summary|partner NAME|invoice NAME]"""
from __future__ import annotations

import os
import sys
from pathlib import Path

from .brain import Brain
from .core import Master
from .invoice import generate_invoice, money

ROOT = Path(__file__).resolve().parent.parent
MASTER = Path(os.environ.get("MASTER_FILE", ROOT / "data" / "master.xlsx"))


def main(argv=None):
    argv = list(sys.argv[1:] if argv is None else argv)
    cmd = argv[0] if argv else "chat"
    if cmd == "serve":
        from .server import serve
        serve(port=int(os.environ.get("PORT", "8765")))
        return
    if not MASTER.exists():
        print(f"Master file nai: {MASTER}\nAsol file ta data/master.xlsx name e rakho, "
              f"ba MASTER_FILE=/path/to/file.xlsx set koro.")
        return
    if cmd == "summary":
        s = Master.load(MASTER).summary()
        print(f"{s['partners']} partners | {s['periods']} periods ({s['first_period']} -> {s['last_period']})")
        print(f"Bill Tk {money(s['total_bill'])} | Paid Tk {money(s['total_paid'])} | DUE Tk {money(s['total_due'])}")
        for t in s["top_due"][:10]:
            print(f"  {t['name']}: Tk {money(t['due'])}")
        return
    if cmd == "invoice" and len(argv) > 1:
        inv = generate_invoice(Master.load(MASTER), " ".join(argv[1:]), ROOT / "output")
        print(f"{inv['partner']}: due Tk {money(inv['total_due'])} ({inv['amount_in_words']})")
        print(inv["pdf"]); print(inv["xlsx"])
        return
    # chat REPL (English / Bangla / Banglish)
    brain = Brain(MASTER, ROOT / "output")
    print("Shadhin HR Agent — Chhayful, English, বাংলা, Banglish e kotha bolo. 'exit' likhle bondho.")
    while True:
        try:
            msg = input("You: ").strip()
        except (EOFError, KeyboardInterrupt):
            break
        if msg.lower() in {"exit", "quit", "bondho"}:
            break
        if msg:
            print("Agent:", brain.chat(msg)["reply"])
