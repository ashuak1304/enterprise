const express = require('express');
const router = express.Router();
const jira = require('../services/jira');
const slack = require('../services/slack');
const sheets = require('../services/sheets');

// In-memory activity log (last 20 completions)
const activityLog = [];

function parseIssueKey(message) {
  const match = message.match(/[A-Z]+-\d+/);
  return match ? match[0] : null;
}

function addActivity(entry) {
  activityLog.unshift({ ...entry, id: Date.now() });
  if (activityLog.length > 20) activityLog.pop();
}

router.post('/complete-task', async (req, res) => {
  const { message, completedBy } = req.body;

  if (!message || !completedBy) {
    return res.status(400).json({ error: 'message and completedBy are required' });
  }

  const issueKey = parseIssueKey(message);
  if (!issueKey) {
    return res.status(400).json({ error: 'No valid Jira issue key found in message (e.g. PROJ-42)' });
  }

  const result = {
    issueKey,
    completedBy,
    timestamp: new Date().toISOString(),
    jira: { success: false },
    slack: { success: false },
    dm: { success: false },
    sheets: { success: false },
  };

  // --- Step 1: Jira ---
  let issueData;
  try {
    issueData = await jira.getIssue(issueKey);
    await jira.transitionToDone(issueKey);
    result.jira = { success: true, summary: issueData.summary, assignee: issueData.assigneeName };
  } catch (err) {
    result.jira = { success: false, error: err.message };
    addActivity(result);
    return res.status(200).json({ ...result, fatal: 'Jira call failed, pipeline stopped' });
  }

  // --- Step 2: Slack channel + DM ---
  let slackResult;
  try {
    slackResult = await slack.notifyTaskDone({
      issueKey,
      summary: issueData.summary,
      completedBy,
      assigneeEmail: issueData.assigneeEmail,
      jiraBaseUrl: process.env.JIRA_BASE_URL,
    });
    result.slack = { success: true, ts: slackResult.channelMessage };
    result.dm = {
      success: !!slackResult.dm,
      ts: slackResult.dm || null,
      error: slackResult.dmError || null,
    };
  } catch (err) {
    result.slack = { success: false, error: err.message };
    result.dm = { success: false, error: 'Skipped because channel post failed' };
  }

  // --- Step 3: Google Sheets ---
  try {
    await sheets.appendCompletionLog({
      issueKey,
      summary: issueData.summary,
      completedBy,
      assigneeEmail: issueData.assigneeEmail,
      jiraStatus: 'Done',
      slackNotified: result.slack.success,
      dmSent: result.dm.success,
    });
    result.sheets = { success: true };
  } catch (err) {
    result.sheets = { success: false, error: err.message };
  }

  addActivity(result);
  return res.status(200).json(result);
});

router.get('/activity', (req, res) => {
  res.json(activityLog);
});

module.exports = router;
