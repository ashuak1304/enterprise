const axios = require('axios');

// In-memory cache: email -> slack user id
const emailToSlackId = {};

function slackClient() {
  return axios.create({
    baseURL: 'https://slack.com/api',
    headers: {
      Authorization: `Bearer ${process.env.SLACK_BOT_TOKEN}`,
      'Content-Type': 'application/json',
    },
  });
}

async function lookupUserByEmail(email) {
  if (emailToSlackId[email]) return emailToSlackId[email];

  const client = slackClient();
  const { data } = await client.get('/users.lookupByEmail', {
    params: { email },
  });

  if (!data.ok) throw new Error(`Slack user lookup failed: ${data.error}`);

  emailToSlackId[email] = data.user.id;
  return data.user.id;
}

async function postToChannel(text) {
  const client = slackClient();
  const { data } = await client.post('/chat.postMessage', {
    channel: process.env.SLACK_CHANNEL_ID,
    text,
  });

  if (!data.ok) throw new Error(`Slack channel post failed: ${data.error}`);
  return data.ts;
}

async function sendDM(userId, text) {
  const client = slackClient();

  const { data: openData } = await client.post('/conversations.open', {
    users: userId,
  });
  if (!openData.ok) throw new Error(`Slack DM open failed: ${openData.error}`);

  const dmChannel = openData.channel.id;

  const { data: msgData } = await client.post('/chat.postMessage', {
    channel: dmChannel,
    text,
  });
  if (!msgData.ok) throw new Error(`Slack DM send failed: ${msgData.error}`);

  return msgData.ts;
}

async function notifyTaskDone({ issueKey, summary, completedBy, assigneeEmail, jiraBaseUrl }) {
  const results = { channelMessage: null, dm: null, slackUserId: null };

  let slackUserId = null;
  if (assigneeEmail) {
    try {
      slackUserId = await lookupUserByEmail(assigneeEmail);
      results.slackUserId = slackUserId;
    } catch (err) {
      results.userLookupError = err.message;
    }
  }

  const channelText = slackUserId
    ? `<@${slackUserId}> ✅ Task *${issueKey}* - _${summary}_ has been marked as Done by *${completedBy}*`
    : `✅ Task *${issueKey}* - _${summary}_ has been marked as Done by *${completedBy}*`;

  try {
    results.channelMessage = await postToChannel(channelText);
  } catch (err) {
    results.channelError = err.message;
    throw err;
  }

  if (slackUserId) {
    try {
      const dmText = `Hey! Your task *${issueKey}* - _${summary}_ has been resolved by *${completedBy}*.\nCheck it on Jira: ${jiraBaseUrl}/browse/${issueKey}`;
      results.dm = await sendDM(slackUserId, dmText);
    } catch (err) {
      results.dmError = err.message;
    }
  }

  return results;
}

async function testConnection() {
  const client = slackClient();
  const { data } = await client.get('/auth.test');
  if (!data.ok) throw new Error(`Slack auth test failed: ${data.error}`);
  return { botId: data.bot_id, team: data.team, user: data.user };
}

module.exports = { notifyTaskDone, testConnection };
