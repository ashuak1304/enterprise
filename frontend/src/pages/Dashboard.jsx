import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import ChatInput from '../components/ChatInput';
import ActivityFeed from '../components/ActivityFeed';
import StatusIndicators from '../components/StatusIndicators';

export default function Dashboard() {
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingItem, setLoadingItem] = useState(null);
  const [error, setError] = useState(null);

  const fetchActivity = useCallback(async () => {
    try {
      const { data } = await axios.get('/api/activity');
      setActivity(data);
    } catch {
      // silently ignore polling errors
    }
  }, []);

  useEffect(() => {
    fetchActivity();
    const id = setInterval(fetchActivity, 10000);
    return () => clearInterval(id);
  }, [fetchActivity]);

  async function handleSubmit(message, completedBy) {
    setLoading(true);
    setError(null);

    const issueKey = message.match(/[A-Z]+-\d+/)?.[0] || '???';
    const optimisticItem = {
      id: `loading-${Date.now()}`,
      issueKey,
      completedBy,
      timestamp: new Date().toISOString(),
      _loading: true,
    };
    setLoadingItem(optimisticItem);

    try {
      const { data } = await axios.post('/api/complete-task', { message, completedBy });
      setActivity((prev) => [data, ...prev].slice(0, 20));
    } catch (err) {
      setError(err.response?.data?.error || 'Server error — is the backend running?');
    } finally {
      setLoading(false);
      setLoadingItem(null);
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white mb-1">Developer Dashboard</h1>
        <p className="text-slate-400 text-sm">
          Mark Jira tasks done and automatically notify your team via Slack and log to Sheets.
        </p>
      </div>

      {/* Status bar */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <span className="text-xs text-slate-500 uppercase tracking-wider font-medium">
          Integration Status
        </span>
        <StatusIndicators />
      </div>

      {/* Chat input card */}
      <div className="bg-slate-800/60 border border-slate-700 rounded-2xl p-5">
        <h2 className="text-sm font-semibold text-slate-300 mb-4 flex items-center gap-2">
          <svg className="w-4 h-4 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
          </svg>
          Complete a Task
        </h2>
        <ChatInput onSubmit={handleSubmit} loading={loading} />
        {error && (
          <div className="mt-3 text-sm text-red-400 bg-red-900/20 border border-red-800/50 rounded-lg px-3 py-2">
            {error}
          </div>
        )}
      </div>

      {/* Activity feed */}
      <div className="bg-slate-800/60 border border-slate-700 rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-slate-300 flex items-center gap-2">
            <svg className="w-4 h-4 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            Live Activity Feed
          </h2>
          <span className="text-xs text-slate-500 bg-slate-700 px-2 py-0.5 rounded-full">
            {activity.length} completion{activity.length !== 1 ? 's' : ''}
          </span>
        </div>
        <ActivityFeed items={activity} loadingItem={loadingItem} />
      </div>
    </div>
  );
}
