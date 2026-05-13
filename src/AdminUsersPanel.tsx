import { useState, useEffect, useCallback } from 'react';
import {
  Users,
  Plus,
  X,
  Trash2,
  RefreshCw,
  AlertCircle,
  Check,
  Shield,
  Eye,
  UserCheck,
} from 'lucide-react';
import type { UserProfile, UserType } from './types';

const ADMIN_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-manage-users`;

const TYPE_CONFIG: Record<UserType, { label: string; cls: string }> = {
  admin:    { label: 'Admin',    cls: 'bg-rose-50 text-rose-700 border-rose-200' },
  internal: { label: 'Internal', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  external: { label: 'External', cls: 'bg-orange-50 text-orange-700 border-orange-200' },
};

const TYPE_ICONS: Record<UserType, React.ElementType> = {
  admin: Shield,
  internal: UserCheck,
  external: Eye,
};

function typeBadge(type: UserType) {
  const cfg = TYPE_CONFIG[type] ?? TYPE_CONFIG.external;
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${cfg.cls}`}>
      {cfg.label}
    </span>
  );
}

interface Props {
  accessToken: string;
  onClose: () => void;
}

export default function AdminUsersPanel({ accessToken, onClose }: Props) {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showAdd, setShowAdd] = useState(false);
  const [addEmail, setAddEmail] = useState('');
  const [addPassword, setAddPassword] = useState('');
  const [addType, setAddType] = useState<UserType>('external');
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [addSuccess, setAddSuccess] = useState(false);

  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const headers = {
    Authorization: `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(ADMIN_URL, { headers });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? 'Failed to load users');
      setUsers(json.data ?? []);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setAdding(true);
    setAddError(null);
    try {
      const res = await fetch(ADMIN_URL, {
        method: 'POST',
        headers,
        body: JSON.stringify({ email: addEmail, password: addPassword, user_type: addType }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? 'Failed to create user');
      setAddSuccess(true);
      setAddEmail('');
      setAddPassword('');
      setAddType('external');
      await load();
      setTimeout(() => { setAddSuccess(false); setShowAdd(false); }, 1500);
    } catch (e: any) {
      setAddError(e.message);
    } finally {
      setAdding(false);
    }
  }

  async function handleChangeType(id: string, user_type: UserType) {
    setUpdatingId(id);
    try {
      const res = await fetch(ADMIN_URL, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ id, user_type }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setUsers(u => u.map(p => p.id === id ? { ...p, user_type } : p));
    } catch {
      // silent — user sees stale state but no crash
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    try {
      const res = await fetch(ADMIN_URL, {
        method: 'DELETE',
        headers,
        body: JSON.stringify({ id }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setUsers(u => u.filter(p => p.id !== id));
    } catch {
      // silent
    } finally {
      setDeletingId(null);
      setConfirmDelete(null);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-slate-800 flex items-center justify-center">
              <Users size={16} className="text-white" />
            </div>
            <div>
              <h2 className="font-bold text-slate-800 leading-tight">User Management</h2>
              <p className="text-xs text-slate-400 mt-0.5">{users.length} registered user{users.length !== 1 ? 's' : ''}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => { setShowAdd(a => !a); setAddError(null); }}
              className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors"
            >
              <Plus size={14} />
              Add User
            </button>
            <button onClick={onClose} className="p-2 rounded-xl hover:bg-slate-100 transition-colors">
              <X size={16} className="text-slate-500" />
            </button>
          </div>
        </div>

        {/* Add User Form */}
        {showAdd && (
          <form onSubmit={handleAdd} className="px-6 py-4 border-b border-slate-100 bg-slate-50 flex-shrink-0 space-y-3">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">New User</p>
            <div className="flex flex-wrap gap-3">
              <input
                type="email"
                placeholder="Email address"
                value={addEmail}
                onChange={e => setAddEmail(e.target.value)}
                required
                className="flex-1 min-w-[180px] px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-300 bg-white"
              />
              <input
                type="password"
                placeholder="Password"
                value={addPassword}
                onChange={e => setAddPassword(e.target.value)}
                required
                minLength={6}
                className="flex-1 min-w-[140px] px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-300 bg-white"
              />
              <select
                value={addType}
                onChange={e => setAddType(e.target.value as UserType)}
                className="px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-300 bg-white text-slate-700"
              >
                <option value="external">External</option>
                <option value="internal">Internal</option>
                <option value="admin">Admin</option>
              </select>
              <button
                type="submit"
                disabled={adding || addSuccess}
                className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors disabled:opacity-60"
              >
                {addSuccess ? <><Check size={14} /> Added</> : adding ? <><RefreshCw size={14} className="animate-spin" /> Adding…</> : 'Create'}
              </button>
            </div>
            {addError && (
              <p className="flex items-center gap-1.5 text-xs text-red-600">
                <AlertCircle size={13} /> {addError}
              </p>
            )}
          </form>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto">
          {error && (
            <div className="m-4 flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm">
              <AlertCircle size={15} />
              <span>{error}</span>
              <button onClick={load} className="ml-auto underline text-xs font-medium">Retry</button>
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-20 gap-3 text-slate-400">
              <RefreshCw size={18} className="animate-spin" />
              <span className="text-sm">Loading users…</span>
            </div>
          ) : users.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-slate-400">
              <Users size={28} className="mb-2 opacity-40" />
              <p className="text-sm">No users yet.</p>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Email</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Role</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">Joined</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {users.map((u, i) => {
                  const Icon = TYPE_ICONS[u.user_type] ?? Eye;
                  return (
                    <tr key={u.id} className={`border-b border-slate-50 ${i % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'}`}>
                      <td className="px-6 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center flex-shrink-0">
                            <Icon size={13} className="text-slate-500" />
                          </div>
                          <span className="text-slate-700 font-medium truncate max-w-[220px]">{u.email ?? '—'}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        {updatingId === u.id ? (
                          <RefreshCw size={14} className="animate-spin text-slate-400" />
                        ) : (
                          <select
                            value={u.user_type}
                            onChange={e => handleChangeType(u.id, e.target.value as UserType)}
                            className="text-xs border border-slate-200 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-slate-300 bg-white text-slate-700"
                          >
                            <option value="external">External</option>
                            <option value="internal">Internal</option>
                            <option value="admin">Admin</option>
                          </select>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-400 whitespace-nowrap">
                        {new Date(u.created_at).toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' })}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        {confirmDelete === u.id ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <span className="text-xs text-slate-500">Delete?</span>
                            <button
                              onClick={() => handleDelete(u.id)}
                              disabled={deletingId === u.id}
                              className="px-2 py-1 text-xs bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-60"
                            >
                              {deletingId === u.id ? <RefreshCw size={11} className="animate-spin" /> : 'Yes'}
                            </button>
                            <button
                              onClick={() => setConfirmDelete(null)}
                              className="px-2 py-1 text-xs bg-slate-100 text-slate-600 rounded-lg hover:bg-slate-200 transition-colors"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setConfirmDelete(u.id)}
                            className="p-1.5 rounded-lg text-slate-300 hover:text-red-500 hover:bg-red-50 transition-colors"
                            title="Delete user"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
