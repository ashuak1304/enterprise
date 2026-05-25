import { useEffect, useState } from 'react';
import axios from 'axios';

const INTEGRATIONS = ['jira', 'slack', 'sheets'];

const LABELS = {
  jira: 'Jira',
  slack: 'Slack',
  sheets: 'Google Sheets',
};

const ICONS = {
  jira: (
    <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" xmlns="http://www.w3.org/2000/svg">
      <path d="M11.571 11.513H0a5.218 5.218 0 0 0 5.232 5.215h2.13v2.057A5.215 5.215 0 0 0 12.575 24V12.518a1.005 1.005 0 0 0-1.004-1.005zm5.723-5.756H5.757a5.215 5.215 0 0 0 5.214 5.214h2.132v2.058a5.218 5.218 0 0 0 5.215 5.214V6.762a1.005 1.005 0 0 0-1.024-1.005zM23.013 0H11.475a5.215 5.215 0 0 0 5.215 5.215h2.129v2.057A5.215 5.215 0 0 0 24.017 12.49V1.005A1.005 1.005 0 0 0 23.013 0z" />
    </svg>
  ),
  slack: (
    <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" xmlns="http://www.w3.org/2000/svg">
      <path d="M5.042 15.165a2.528 2.528 0 0 1-2.52 2.523A2.528 2.528 0 0 1 0 15.165a2.527 2.527 0 0 1 2.522-2.52h2.52v2.52zm1.271 0a2.527 2.527 0 0 1 2.521-2.52 2.527 2.527 0 0 1 2.521 2.52v6.313A2.528 2.528 0 0 1 8.834 24a2.528 2.528 0 0 1-2.521-2.522v-6.313zM8.834 5.042a2.528 2.528 0 0 1-2.521-2.52A2.528 2.528 0 0 1 8.834 0a2.528 2.528 0 0 1 2.521 2.522v2.52H8.834zm0 1.271a2.528 2.528 0 0 1 2.521 2.521 2.528 2.528 0 0 1-2.521 2.521H2.522A2.528 2.528 0 0 1 0 8.834a2.528 2.528 0 0 1 2.522-2.521h6.312zm10.122 2.521a2.528 2.528 0 0 1 2.522-2.521A2.528 2.528 0 0 1 24 8.834a2.528 2.528 0 0 1-2.522 2.521h-2.522V8.834zm-1.268 0a2.528 2.528 0 0 1-2.523 2.521 2.527 2.527 0 0 1-2.52-2.521V2.522A2.527 2.527 0 0 1 15.165 0a2.528 2.528 0 0 1 2.523 2.522v6.312zm-2.523 10.122a2.528 2.528 0 0 1 2.523 2.522A2.528 2.528 0 0 1 15.165 24a2.527 2.527 0 0 1-2.52-2.522v-2.522h2.52zm0-1.268a2.527 2.527 0 0 1-2.52-2.523 2.526 2.526 0 0 1 2.52-2.52h6.313A2.527 2.527 0 0 1 24 15.165a2.528 2.528 0 0 1-2.522 2.523h-6.313z" />
    </svg>
  ),
  sheets: (
    <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" xmlns="http://www.w3.org/2000/svg">
      <path d="M11.318 12.545H7.91v-1.909h3.41v1.91zm0 3.274H7.91V13.91h3.41v1.909zM7.91 8.727h3.41v1.91H7.91zm6.546 3.818h-1.637v-1.909h1.637v1.91zm0 3.274h-1.637V13.91h1.637v1.909zm-1.637-7.092h1.637v1.91h-1.637zm-8.183 8.182V6.818h2.728V4.636H4.545v1.364H2.182v13.636h.545v.727H0V3.273h4.545V2.182h2.182V.727h2.182V0H15.27v1.636h2.183v1.637h2.182v.91H4.909v10.727H4.636zM6.545 2.727H4.91v.546h1.636v-.546zm13.364 7.364v-1.91h-.909V6.364h-2.727v1.818h-.91V9.09h-.545v13.274h5.636V9.09h-.545zm-.91 11.636h-2.727v-1.636h2.727v1.636zm0-3.273h-2.727v-1.636h2.727v1.636zm0-3.272h-2.727v-1.637h2.727v1.637zm0-3.273h-2.727V10.91h2.727v1.272z"/>
    </svg>
  ),
};

function StatusDot({ status }) {
  if (status === 'checking')
    return (
      <span className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse inline-block" />
    );
  if (status === 'ok')
    return <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />;
  if (status === 'error')
    return <span className="w-2 h-2 rounded-full bg-red-400 inline-block" />;
  return <span className="w-2 h-2 rounded-full bg-slate-500 inline-block" />;
}

export default function StatusIndicators() {
  const [statuses, setStatuses] = useState({ jira: 'idle', slack: 'idle', sheets: 'idle' });

  async function checkAll() {
    setStatuses({ jira: 'checking', slack: 'checking', sheets: 'checking' });
    const results = await Promise.allSettled(
      INTEGRATIONS.map((integration) =>
        axios.post('/api/test-connection', { integration }).then((r) => r.data)
      )
    );
    const next = {};
    INTEGRATIONS.forEach((key, i) => {
      const r = results[i];
      next[key] = r.status === 'fulfilled' && r.value.success ? 'ok' : 'error';
    });
    setStatuses(next);
  }

  useEffect(() => {
    checkAll();
  }, []);

  return (
    <div className="flex items-center gap-3 flex-wrap">
      {INTEGRATIONS.map((key) => (
        <button
          key={key}
          onClick={checkAll}
          title="Click to refresh status"
          className="flex items-center gap-2 bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm hover:bg-slate-750 transition-colors"
        >
          <span
            className={
              key === 'jira'
                ? 'text-blue-400'
                : key === 'slack'
                ? 'text-purple-400'
                : 'text-emerald-400'
            }
          >
            {ICONS[key]}
          </span>
          <span className="text-slate-300 font-medium">{LABELS[key]}</span>
          <StatusDot status={statuses[key]} />
        </button>
      ))}
    </div>
  );
}
