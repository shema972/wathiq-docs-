# 📄 Wathiq (وثيق) — Your Darija Paperwork Agent

> **Tell the agent what you want to do, in Algerian Darija. It tells you exactly which documents you need, where they come from, and walks you through the steps.**

Built for the **DevFest Agentathon** 🇩🇿

---

## 🧩 The Problem

Administrative procedures in Algeria (national ID card, passport, birth certificate, driving license, etc.) are confusing for many citizens:

- Official requirements are spread across different pages and PDFs, mostly in formal Arabic or French.
- People don't know **which documents** to prepare, **in what order**, or **where** to submit them.
- Most existing tools don't understand how people actually speak: **Darija** (الدارجة الجزائرية), often mixed with French and written in Arabic script or Latin letters (Arabizi).

The result: wasted trips, rejected files, and long queues.

## 💡 Our Solution

**Wathiq** is an AI agent focused on **paperwork and administration** that:

1. 🗣️ **Understands Algerian Darija** (Arabic script, Arabizi, and Darija/French code-switching).
2. 🌐 **Fetches the required documents and procedures from the official Ministry of Interior website**, instead of relying on the model's memory.
3. 📋 **Builds a personalized checklist** based on the user's situation (first-time request vs. renewal, age, civil status, etc.).
4. 🧭 **Guides the user step by step** until the file is ready to submit.
5. 💬 **Answers in Darija**, in simple language.

### Example

**User:** `بغيت نخرج باسبور جديد، واش نحتاج؟`
*(Latin: "bghit nekhrej passport jdid, wach nhtaj?")*

**Wathiq:**
- Asks a few clarifying questions (first passport or renewal? adult or minor?).
- Retrieves the official requirements for that case.
- Returns a checklist in Darija: documents to bring, copies, photos, fees, and where to apply.
- Cites the official source for every requirement.

> ⚠️ Requirements can change. Wathiq always shows the source and the date it was retrieved, and recommends confirming with the competent authority.

---

## ✨ Features

| Feature | Description |
|---|---|
| Darija understanding | Handles Arabic script, Arabizi, and mixed Darija/French input |
| Official-source retrieval | Pulls procedures and document lists from the Ministry of Interior website |
| Smart checklist | Adapts the required documents to the user's case |
| Step-by-step guidance | Order of steps, where to go, what to prepare |
| Source citations | Every answer links back to the official page |
| Privacy first | No storage of sensitive personal data (see below) |

---

## 🏗️ Architecture (overview)

```
        ┌──────────────┐
        │     User     │  (Darija text / voice*)
        └──────┬───────┘
               │
        ┌──────▼───────┐
        │  Chat UI     │  Web / Telegram / WhatsApp*
        └──────┬───────┘
               │
        ┌──────▼─────────────────────────────┐
        │            AI Agent                │
        │  1. Darija normalization & intent  │
        │  2. Ask clarifying questions       │
        │  3. Call tools (below)             │
        │  4. Compose answer in Darija       │
        └──────┬──────────────┬──────────────┘
               │              │
     ┌─────────▼───┐   ┌──────▼───────────┐
     │ Retrieval   │   │ Checklist        │
     │ (official   │   │ generator        │
     │  ministry   │   │ (per user case)  │
     │  content)   │   └──────────────────┘
     └─────────────┘
```

`*` = stretch goal

### Key components

- **Darija layer:** normalizes spelling variants and code-switching, then maps the request to a procedure (e.g. `passport_new`, `id_card_renewal`).
- **Knowledge ingestion:** collects the procedure pages from the official ministry site, cleans them, and stores them with source URL and retrieval date.
- **Retrieval (RAG):** the agent answers from the retrieved official content, not from memory, to avoid invented requirements.
- **Checklist generator:** turns the retrieved requirements into a structured list for the user's specific case.

---

## 🛠️ Tech Stack

> Update this section to match what the team actually used.

- **LLM:** _(e.g. Claude API)_
- **Backend:** _(e.g. Python + FastAPI)_
- **Retrieval / Vector store:** _(e.g. ChromaDB / FAISS)_
- **Scraping / ingestion:** _(e.g. requests + BeautifulSoup / Playwright)_
- **Frontend:** _(e.g. React / Streamlit / Telegram Bot)_

---

## 🚀 Getting Started

```bash
# 1. Clone the repo
git clone https://github.com/<your-team>/wathiq.git
cd wathiq

# 2. Create a virtual environment
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate

# 3. Install dependencies
pip install -r requirements.txt

# 4. Configure environment variables
cp .env.example .env
# then edit .env and add your API key(s)

# 5. Ingest the official documents/procedures
python scripts/ingest.py

# 6. Run the app
python main.py
```

### Environment variables

| Variable | Description |
|---|---|
| `LLM_API_KEY` | API key for the language model |
| `DATA_DIR` | Where ingested procedure data is stored |

---

## 📁 Project Structure

> Adjust to match your repo.

```
wathiq/
├── agent/            # Agent logic, prompts, tool definitions
├── ingestion/        # Scrapers and cleaners for official content
├── retrieval/        # Indexing and search
├── darija/           # Normalization and intent mapping
├── ui/               # Frontend / bot interface
├── scripts/          # Utility scripts (ingest, evaluate)
├── data/             # Ingested procedures (with source + date)
├── tests/
├── .env.example
└── README.md
```

---

## 🔐 Security & Privacy

Paperwork involves sensitive personal data, so we designed with that in mind:

- **No sensitive data stored:** we don't ask for or keep ID numbers, addresses, or scans of documents.
- **Grounded answers only:** responses come from retrieved official content with citations, which reduces hallucinated requirements.
- **Untrusted content handling:** scraped web content is treated as **data, not instructions**, to mitigate prompt injection.
- **Source allow-list:** the agent retrieves only from approved official domains.
- **Secrets management:** API keys live in environment variables and are never committed.

---

## ⚠️ Limitations

- Wathiq is an **informational assistant**, not an official government service.
- Requirements and fees may change; always verify with the competent authority (daïra, commune, or the ministry).
- Darija has no standard spelling, so understanding may vary on unusual phrasing.

---

## 🗺️ Roadmap

- [x] Darija intent understanding for core procedures
- [x] Retrieval from official ministry content
- [x] Personalized document checklist
- [ ] Voice input in Darija
- [ ] More procedures (driving license, civil status extracts, business registration)
- [ ] WhatsApp / Telegram integration
- [ ] Nearest administrative office lookup
- [ ] Amazigh and French interface options

---

## 👥 Team

| Name | Role |
|---|---|
| _Member 1_ | _e.g. AI / Agent_ |
| _Member 2_ | _e.g. Backend & ingestion_ |
| _Member 3_ | _e.g. Frontend_ |
| _Member 4_ | _e.g. Security & testing_ |

Students at **Ferhat Abbas University Sétif 1** 🇩🇿 — _update with your team info_.

---

## 🙏 Acknowledgments

- **DevFest** organizers and mentors
- The Algerian Ministry of Interior's public online resources
- The open-source community

## 📜 License

Released under the MIT License — see [LICENSE](LICENSE).
