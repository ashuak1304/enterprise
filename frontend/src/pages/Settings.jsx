import { useState } from 'react';
import axios from 'axios';

const FIELDS = {
  jira: [
    { key: 'jiraBaseUrl', label: 'Base URL', placeholder: 'https://yourcompany.atlassian.net', configKey: 'jiraBaseUrl' },
    { key: 'jiraEmail', label: 'Account Email', placeholder: 'you@company.com', configKey: 'jiraEmail' },
    { key: 'jiraApiToken', label: 'API Token', placeholder: 'ATATT3x...', secret: true, configKey: 'jiraApiToken' },
    { key: 'jiraProjectKey', label: 'Project Key', placeholder: 'PROJ', configKey: 'jiraProjectKey' },
  ],
  slack: [
    { key: 'slackBotToken', label: 'Bot Token', placeholder: 'xoxb-...', secret: true, configKey: 'slackBotToken' },
    { key: 'slackChannelId', label: 'Group Channel ID', placeholder: 'C0XXXXXXXXX', configKey: 'slackChannelId' },
  ],
  sheets: [
    { key: 'sheetsSpreadsheetId', label: 'Spreadsheet ID', placeholder: '1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgVE2upms', configKey: 'sheetsSpreadsheetId' },
    { key: 'googleServiceAccountJson', label: 'Service Account JSON', placeholder: '{"type":"service_account",...}', secret: true, textarea: true, configKey: 'googleServiceAccountJson' },
  ],
};

const SECTION_LABELS = {
  jira: { label: 'Jira', color: 'text-blue-400', bg: 'bg-blue-950/30 border-blue-800/50' },
  slack: { label: 'Slack', color: 'text-purple-400', bg: 'bg-purple-950/30 border-purple-800/50' },
  sheets: { label: 'Google Sheets', color: 'text-emerald-400', bg: 'bg-emerald-950/30 border-emerald-800/50' },
};

function useLocalSettings() {
  const [values, setValues] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('ef_settings') || '{}');
    } catch {
      return {};
    }
  });

  function set(key, value) {
    setValues((prev) => {
      const next = { ...prev, [key]: value };
      localStorage.setItem('ef_settings', JSON.stringify(next));
      return next;
    });
  }

  return [values, set];
}

function TestButton({ integration, config }) {
  const [status, setStatus] = useState(null);
  const [detail, setDetail] = useState('');
  const [loading, setLoading] = useState(false);

  async function test() {
    setLoading(true);
    setStatus(null);
    try {
      const { data } = await axios.post('/api/test-connection', { integration, config });
      setStatus(data.success ? 'ok' : 'error');
      setDetail(data.success ? JSON.stringify(data.data, null, 2) : data.error);
    } catch (err) {
      setStatus('error');
      setDetail(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2">
      <button
        onClick={test}
        disabled={loading}
        className="flex items-center gap-2 px-4 py-2 text-sm bg-slate-700 hover:bg-slate-600 disabled:opacity-50 text-white rounded-lg transition-colors"
      >
        {loading ? (
          <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
          </svg>
        ) : (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        )}
        Test Connection
      </button>
      {status && (
        <div
          className={`text-xs rounded-lg px-3 py-2 font-mono whitespace-pre-wrap ${
            status === 'ok'
              ? 'bg-emerald-900/30 text-emerald-400 border border-emerald-800/50'
              : 'bg-red-900/30 text-red-400 border border-red-800/50'
          }`}
        >
          {status === 'ok' ? '✓ Connected\n' : '✗ Failed\n'}{detail}
        </div>
      )}
    </div>
  );
}

export default function Settings() {
  const [settings, setSetting] = useLocalSettings();
  const [showSecrets, setShowSecrets] = useState({});

  function toggleSecret(key) {
    setShowSecrets((p) => ({ ...p, [key]: !p[key] }));
  }

  function buildConfig(integration) {
    const config = {};
    FIELDS[integration].forEach(({ key, configKey }) => {
      if (settings[key]) config[configKey] = settings[key];
    });
    return config;
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white mb-1">Settings</h1>
        <p className="text-slate-400 text-sm">
          Configure your integration credentials. Values are saved to localStorage and sent to the backend only when testing.
        </p>
      </div>

      {Object.entries(FIELDS).map(([integration, fields]) => {
        const { label, color, bg } = SECTION_LABELS[integration];
        return (
          <div key={integration} className={`rounded-2xl border p-6 space-y-5 ${bg}`}>
            <h2 className={`text-base font-semibold ${color}`}>{label}</h2>

            <div className="space-y-4">
              {fields.map(({ key, label: fieldLabel, placeholder, secret, textarea }) => (
                <div key={key}>
                  <label className="block text-sm text-slate-300 mb-1.5">{fieldLabel}</label>
                  <div className="relative">
                    {textarea ? (
                      <textarea
                        value={settings[key] || ''}
                        onChange={(e) => setSetting(key, e.target.value)}
                        placeholder={placeholder}
                        rows={4}
                        className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-mono resize-y"
                      />
                    ) : (
                      <input
                        type={secret && !showSecrets[key] ? 'password' : 'text'}
                        value={settings[key] || ''}
                        onChange={(e) => setSetting(key, e.target.value)}
                        placeholder={placeholder}
                        className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 pr-10"
                      />
                    )}
                    {secret && !textarea && (
                      <button
                        type="button"
                        onClick={() => toggleSecret(key)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                      >
                        {showSecrets[key] ? (
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                              d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                          </svg>
                        ) : (
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                              d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                              d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-1 border-t border-slate-700/50">
              <TestButton integration={integration} config={buildConfig(integration)} />
            </div>
          </div>
        );
      })}

      <p className="text-xs text-slate-600 text-center pb-4">
        Credentials are stored in your browser's localStorage and never sent to any server except your own backend.
      </p>
    </div>
  );
}
