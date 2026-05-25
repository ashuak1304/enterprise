# EnterpriseFlow

A developer productivity platform that lets you complete Jira tasks via a natural language chat interface, with automatic Slack notifications and Google Sheets logging.

## What it does

Type something like **"Task PROJ-42 is done"** and EnterpriseFlow will:

1. Transition the Jira issue to **Done**
2. Post a message in your Slack group channel tagging the assignee
3. Send a **Slack DM** to the assignee confirming resolution
4. Append a completion row to a **Google Sheet**

---

## Project Structure

```
EnterpriseFlow/
├── backend/
│   ├── services/
│   │   ├── jira.js        # Jira API calls
│   │   ├── slack.js       # Slack API calls + email→user cache
│   │   └── sheets.js      # Google Sheets append
│   ├── routes/
│   │   ├── tasks.js       # POST /api/complete-task, GET /api/activity
│   │   └── settings.js    # POST /api/test-connection
│   ├── server.js
│   ├── .env               # Your credentials (never commit this)
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── ChatInput.jsx
│   │   │   ├── ActivityFeed.jsx
│   │   │   └── StatusIndicators.jsx
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx
│   │   │   └── Settings.jsx
│   │   └── App.jsx
│   ├── index.html
│   └── package.json
└── README.md
```

---

## Prerequisites

- Node.js 18+
- A Jira Cloud account with an API token
- A Slack workspace with a bot app
- A Google Cloud service account with Sheets API enabled

---

## Setup

### 1. Clone and install

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Configure backend environment

Edit `backend/.env` with your credentials:

```env
JIRA_BASE_URL=https://yourcompany.atlassian.net
JIRA_EMAIL=you@company.com
JIRA_API_TOKEN=your_jira_api_token
JIRA_PROJECT_KEY=PROJ

SLACK_BOT_TOKEN=xoxb-your-bot-token
SLACK_CHANNEL_ID=C0XXXXXXXXX

SHEETS_SPREADSHEET_ID=your_spreadsheet_id
GOOGLE_SERVICE_ACCOUNT_JSON={"type":"service_account","project_id":"..."}

PORT=5000
```

### 3. Run locally

```bash
# Terminal 1 — Backend
cd backend
npm run dev

# Terminal 2 — Frontend
cd frontend
npm run dev
```

Open **http://localhost:3000** in your browser.

---

## Getting Credentials

### Jira API Token
1. Go to https://id.atlassian.com/manage-profile/security/api-tokens
2. Create a new token and copy it
3. Your email is your Atlassian account email

### Slack Bot Token
1. Go to https://api.slack.com/apps → Create New App
2. Add these **Bot Token Scopes**: `chat:write`, `im:write`, `im:read`, `users:read`, `users:read.email`
3. Install to your workspace and copy the **Bot User OAuth Token** (`xoxb-...`)
4. Invite the bot to your group channel: `/invite @your-bot-name`

### Google Sheets Service Account
1. Go to Google Cloud Console → IAM & Admin → Service Accounts
2. Create a service account, download the JSON key
3. Enable the **Google Sheets API** for your project
4. Share your spreadsheet with the service account email (Editor access)
5. Paste the entire JSON content into `GOOGLE_SERVICE_ACCOUNT_JSON`

### Google Sheet Format
The sheet should have headers in row 1:
```
Timestamp | Issue Key | Summary | Completed By | Assignee Email | Jira Status | Slack Notified | DM Sent
```
Or leave it blank — rows will be appended from row 1 onward.

---

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/complete-task` | Parse message, run full pipeline |
| `GET` | `/api/activity` | Last 20 completions (in-memory) |
| `POST` | `/api/test-connection` | Test a single integration |

### POST /api/complete-task

```json
{
  "message": "Task PROJ-42 is done",
  "completedBy": "Alice"
}
```

Response:
```json
{
  "issueKey": "PROJ-42",
  "completedBy": "Alice",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "jira":   { "success": true, "summary": "Fix login bug", "assignee": "Bob" },
  "slack":  { "success": true, "ts": "1705312200.123456" },
  "dm":     { "success": true, "ts": "1705312201.654321" },
  "sheets": { "success": true }
}
```

---

## Error Handling

- If **Jira fails** → pipeline stops immediately, no Slack/Sheets calls made
- If **Slack channel post fails** → DM and Sheets are still attempted
- If **DM fails** → Sheets logging still proceeds
- Each integration reports success/failure independently in the response and UI
