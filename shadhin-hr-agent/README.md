# Shadhin HR Agent

![Shadhin](static/assets/shadhin-logo.png)

AI chatbot agent with a brain for the **Shadhin Music Partner Report** master file.
Expert in **English, বাংলা and Banglish** — it replies in the language you use.

## What it can do

**From the master file** (265 partners × 34 periods in the Nov 2026 master):
- Any information: partner due/info, period totals, top dues, pending invoice/report/payment lists, full summary
- Add a new partner, add a new period block (formulas rebuilt automatically)
- Edit bill / report sent / invoice received / bill paid / paid date — **only after your confirmation**, always with a timestamped backup + audit log. Nothing is ever deleted.
- Generate invoices (PDF + XLSX, Shadhin logo, amount in words in lakh/crore style)

**Anything else you ask** — letter, email, application, notice, certificate, report, plan, table, calculation, draft: the agent makes the file for you (md/txt/pdf/csv/xlsx) in `output/`.

Examples:
- `total due koto?` · `Dhruba Music Station er due koto?` · `মোট বকেয়া কত?`
- `top due kar kar?` · `pending invoice list dao`
- `invoice banao HW Productions er jonno`
- `notun partner add koro: XYZ Music` · `add period Dec'26 to Jan'27`
- `Example Records ke Oct'26 to Nov'26 period e Tk 60000 paid mark koro` → agent asks confirmation → `ha`
- `ekta letter banao partner payment reminder niye` · `calculate 125000 + 47500 * 2`

## Brain

Set an LLM API key for the full AI brain (any OpenAI-compatible API — Groq, OpenAI, OpenRouter, Ollama). The model must use tools for every number, so it cannot invent figures. Without a key, the built-in English/Bangla/Banglish expert parser still answers and acts.

```bash
cp .env.example .env   # set LLM_API_KEY etc.
```

## Run

```bash
pip install -r requirements.txt
# put the real master file here (never committed to GitHub):
cp "/path/Shadhin_Music_Partner_Report_Upto_Nov_2026.xlsx" data/master.xlsx
python -m shadhin_hr_agent serve     # web chat: http://127.0.0.1:8765
python -m shadhin_hr_agent chat      # terminal chat
python -m shadhin_hr_agent summary
python -m shadhin_hr_agent invoice "Dhruba Music Station"
```

No master yet? Demo with synthetic data: `python -m shadhin_hr_agent.sample data/master.xlsx`

## Safety

- **Master financial data never goes to GitHub** — `data/*.xlsx`, backups and audit log are gitignored. This repo is code + logo + synthetic sample only.
- Every write: backup in `data/backups/` + entry in `data/audit-log.jsonl` (old → new).
- Optional `AGENT_TOKEN` protects the API. Keep the server private / behind login if deployed online.
- Company letterhead details: copy `config.example.json` to `config.json` and fill address/email/phone.

## Tests

```bash
python -m unittest discover -s tests -v
```

## For Chhayful — quick start

1. Put the master file at `data/master.xlsx` (or attach it in the chat with the 📎 button — an attached .xlsx becomes the new master after validation).
2. Set your site password: `AGENT_PASSWORD=your-password` in `.env` (or environment). The site, chat, attach and downloads stay locked until the correct password is entered.
3. Optional AI brain: set `LLM_API_KEY` (Groq/OpenAI-compatible). Without it, the offline English/Bangla/Banglish expert parser answers.
4. Run: `python -m shadhin_hr_agent serve` → open http://127.0.0.1:8765

Ask for any info from the file (only that info is given), ask it to make invoice/letter/report files, add partners/periods, or update bill/payment/invoice/report — updates write to the sheet with backup + audit log. Say "main file dao" to download the updated master file.

**The master file is never committed to GitHub** (sensitive payment data; `data/*.xlsx` is gitignored).
