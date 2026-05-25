const { google } = require('googleapis');

function getSheetsClient() {
  const credentialsJson = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (!credentialsJson) throw new Error('GOOGLE_SERVICE_ACCOUNT_JSON is not set');

  const credentials = JSON.parse(credentialsJson);

  const auth = new google.auth.GoogleAuth({
    credentials,
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });

  return google.sheets({ version: 'v4', auth });
}

async function appendCompletionLog({
  issueKey,
  summary,
  completedBy,
  assigneeEmail,
  jiraStatus,
  slackNotified,
  dmSent,
}) {
  const sheets = getSheetsClient();
  const spreadsheetId = process.env.SHEETS_SPREADSHEET_ID;

  const timestamp = new Date().toISOString();
  const row = [
    timestamp,
    issueKey,
    summary,
    completedBy,
    assigneeEmail || '',
    jiraStatus || 'Done',
    slackNotified ? 'Yes' : 'No',
    dmSent ? 'Yes' : 'No',
  ];

  await sheets.spreadsheets.values.append({
    spreadsheetId,
    range: 'Sheet1!A:H',
    valueInputOption: 'USER_ENTERED',
    requestBody: { values: [row] },
  });

  return row;
}

async function testConnection() {
  const sheets = getSheetsClient();
  const spreadsheetId = process.env.SHEETS_SPREADSHEET_ID;
  const { data } = await sheets.spreadsheets.get({ spreadsheetId });
  return { title: data.properties.title, sheets: data.sheets.length };
}

module.exports = { appendCompletionLog, testConnection };
