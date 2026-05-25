const express = require('express');
const router = express.Router();
const jira = require('../services/jira');
const slack = require('../services/slack');
const sheets = require('../services/sheets');

router.post('/test-connection', async (req, res) => {
  const { integration, config } = req.body;

  // Allow overriding env vars with request-time config for live testing
  if (config) {
    if (config.jiraBaseUrl) process.env.JIRA_BASE_URL = config.jiraBaseUrl;
    if (config.jiraEmail) process.env.JIRA_EMAIL = config.jiraEmail;
    if (config.jiraApiToken) process.env.JIRA_API_TOKEN = config.jiraApiToken;
    if (config.slackBotToken) process.env.SLACK_BOT_TOKEN = config.slackBotToken;
    if (config.slackChannelId) process.env.SLACK_CHANNEL_ID = config.slackChannelId;
    if (config.sheetsSpreadsheetId) process.env.SHEETS_SPREADSHEET_ID = config.sheetsSpreadsheetId;
    if (config.googleServiceAccountJson) process.env.GOOGLE_SERVICE_ACCOUNT_JSON = config.googleServiceAccountJson;
  }

  try {
    let data;
    if (integration === 'jira') {
      data = await jira.testConnection();
    } else if (integration === 'slack') {
      data = await slack.testConnection();
    } else if (integration === 'sheets') {
      data = await sheets.testConnection();
    } else {
      return res.status(400).json({ success: false, error: 'Unknown integration' });
    }
    res.json({ success: true, data });
  } catch (err) {
    res.json({ success: false, error: err.message });
  }
});

module.exports = router;
