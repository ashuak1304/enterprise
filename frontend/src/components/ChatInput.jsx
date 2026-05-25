import { useState } from 'react';

export default function ChatInput({ onSubmit, loading }) {
  const [message, setMessage] = useState('');
  const [user, setUser] = useState(() => localStorage.getItem('ef_username') || '');

  function handleUserChange(e) {
    setUser(e.target.value);
    localStorage.setItem('ef_username', e.target.value);
  }

  function handleSubmit(e) {
    e.preventDefault();
    const trimmed = message.trim();
    const trimmedUser = user.trim();
    if (!trimmed || !trimmedUser || loading) return;
    onSubmit(trimmed, trimmedUser);
    setMessage('');
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  }

  const hasIssueKey = /[A-Z]+-\d+/.test(message);

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="flex gap-3">
        <input
          type="text"
          value={user}
          onChange={handleUserChange}
          placeholder="Your name"
          className="w-44 bg-slate-800 border border-slate-600 rounded-lg px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
        />
        <div className="flex-1 relative">
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder='Type a message like "Task PROJ-42 is done" or "I completed ENG-101"'
            rows={2}
            disabled={loading}
            className="w-full bg-slate-800 border border-slate-600 rounded-lg px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 resize-none disabled:opacity-50"
          />
          {hasIssueKey && (
            <span className="absolute right-3 top-2.5 text-xs text-indigo-400 font-mono bg-indigo-950 px-1.5 py-0.5 rounded">
              {message.match(/[A-Z]+-\d+/)[0]}
            </span>
          )}
        </div>
        <button
          type="submit"
          disabled={loading || !message.trim() || !user.trim()}
          className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors flex items-center gap-2 self-start"
        >
          {loading ? (
            <>
              <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
              </svg>
              Working...
            </>
          ) : (
            <>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
              </svg>
              Complete
            </>
          )}
        </button>
      </div>
      <p className="text-xs text-slate-500">
        Press <kbd className="bg-slate-700 px-1 py-0.5 rounded text-slate-300">Enter</kbd> to submit &bull; Include a Jira key like <span className="text-indigo-400 font-mono">PROJ-42</span>
      </p>
    </form>
  );
}
