const axios = require('axios');

function getAuthHeader() {
  const { JIRA_EMAIL, JIRA_API_TOKEN } = process.env;
  const encoded = Buffer.from(`${JIRA_EMAIL}:${JIRA_API_TOKEN}`).toString('base64');
  return `Basic ${encoded}`;
}

function jiraClient() {
  return axios.create({
    baseURL: process.env.JIRA_BASE_URL,
    headers: {
      Authorization: getAuthHeader(),
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
  });
}

async function getIssue(issueKey) {
  const client = jiraClient();
  const { data } = await client.get(
    `/rest/api/3/issue/${issueKey}?fields=assignee,summary,status`
  );
  return {
    key: data.key,
    summary: data.fields.summary,
    status: data.fields.status?.name,
    assigneeEmail: data.fields.assignee?.emailAddress || null,
    assigneeName: data.fields.assignee?.displayName || 'Unassigned',
  };
}

async function transitionToDone(issueKey) {
  const client = jiraClient();

  const { data: transitionsData } = await client.get(
    `/rest/api/3/issue/${issueKey}/transitions`
  );

  const doneTransition = transitionsData.transitions.find(
    (t) => t.name.toLowerCase() === 'done'
  );

  if (!doneTransition) {
    const available = transitionsData.transitions.map((t) => t.name).join(', ');
    throw new Error(`No "Done" transition found. Available: ${available}`);
  }

  await client.post(`/rest/api/3/issue/${issueKey}/transitions`, {
    transition: { id: doneTransition.id },
  });

  return doneTransition.id;
}

async function testConnection() {
  const client = jiraClient();
  const { data } = await client.get('/rest/api/3/myself');
  return { accountId: data.accountId, displayName: data.displayName };
}

module.exports = { getIssue, transitionToDone, testConnection };
