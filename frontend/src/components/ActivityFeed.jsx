import { useEffect, useRef } from 'react';

function StepBadge({ label, status, error }) {
  if (status === 'pending')
    return (
      <span className="inline-flex items-center gap-1 text-xs bg-slate-700 text-slate-400 px-2 py-0.5 rounded-full">
        <svg className="animate-spin w-3 h-3" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
        </svg>
        {label}
      </span>
    );
  if (status === true)
    return (
      <span className="inline-flex items-center gap-1 text-xs bg-emerald-900/50 text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-800">
        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
        </svg>
        {label}
      </span>
    );
  return (
    <span
      title={error}
      className="inline-flex items-center gap-1 text-xs bg-red-900/40 text-red-400 px-2 py-0.5 rounded-full border border-red-800 cursor-help"
    >
      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
      </svg>
      {label}
    </span>
  );
}

function ActivityItem({ item, isNew }) {
  const isLoading = item._loading;

  return (
    <div
      className={`rounded-xl border p-4 transition-all duration-500 ${
        isNew
          ? 'border-indigo-500/50 bg-indigo-950/30'
          : 'border-slate-700 bg-slate-800/50'
      }`}
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-mono text-sm font-semibold text-indigo-400 bg-indigo-950 px-2 py-0.5 rounded shrink-0">
            {item.issueKey}
          </span>
          {item.jira?.summary && (
            <span className="text-sm text-slate-300 truncate">{item.jira.summary}</span>
          )}
        </div>
        <time className="text-xs text-slate-500 shrink-0">
          {new Date(item.timestamp).toLocaleTimeString()}
        </time>
      </div>

      <div className="flex items-center gap-1.5 flex-wrap mb-2">
        <StepBadge
          label="Jira"
          status={isLoading ? 'pending' : item.jira?.success}
          error={item.jira?.error}
        />
        <StepBadge
          label="Slack"
          status={isLoading ? 'pending' : item.slack?.success}
          error={item.slack?.error}
        />
        <StepBadge
          label="DM"
          status={isLoading ? 'pending' : item.dm?.success}
          error={item.dm?.error}
        />
        <StepBadge
          label="Sheets"
          status={isLoading ? 'pending' : item.sheets?.success}
          error={item.sheets?.error}
        />
      </div>

      <p className="text-xs text-slate-500">
        by <span className="text-slate-400 font-medium">{item.completedBy}</span>
        {item.jira?.assignee && item.jira.assignee !== 'Unassigned' && (
          <>
            {' '}
            &rarr; assigned to{' '}
            <span className="text-slate-400 font-medium">{item.jira.assignee}</span>
          </>
        )}
      </p>

      {item.fatal && (
        <p className="mt-2 text-xs text-red-400 bg-red-900/20 border border-red-800/50 rounded px-2 py-1">
          {item.fatal}
        </p>
      )}
    </div>
  );
}

export default function ActivityFeed({ items, loadingItem }) {
  const topRef = useRef(null);

  useEffect(() => {
    if (loadingItem && topRef.current) {
      topRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [loadingItem]);

  const allItems = loadingItem ? [loadingItem, ...items] : items;

  if (allItems.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-slate-500">
        <svg className="w-10 h-10 mb-3 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
            d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
        </svg>
        <p className="text-sm">No activity yet. Complete a task to see it here.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3 overflow-y-auto max-h-[480px] pr-1">
      <div ref={topRef} />
      {allItems.map((item, i) => (
        <ActivityItem key={item.id || `loading-${i}`} item={item} isNew={i === 0} />
      ))}
    </div>
  );
}
