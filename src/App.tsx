import { useState, useEffect, useMemo } from 'react';
import {
  Users,
  DollarSign,
  CheckCircle,
  RefreshCw,
  Search,
  Filter,
  TrendingUp,
  ChevronUp,
  ChevronDown,
  ExternalLink,
  AlertCircle,
  Image,
  X,
  ChevronLeft,
  ChevronRight,
  Download,
  Copy,
  Check,
  LogOut,
  Mail,
  Facebook,
  Info,
} from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import type { SalesRecord, ApiResponse, UserType } from './types';
import { supabase } from './supabase';
import LoginPage from './LoginPage';
import AdminUsersPanel from './AdminUsersPanel';

const API_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/sales-report-proxy`;

type SortKey = keyof SalesRecord;
type SortDir = 'asc' | 'desc';

function paymentTypeLabel(row: SalesRecord): string {
  if (row.payment_status === 'PAID' && row.account_status === 'PENDING') return 'Down';
  if (row.payment_status === 'PAID') return 'Full';
  if (row.payment_status === 'PENDING') return 'Down';
  return '';
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(amount);
}

function formatDate(date: string | null) {
  if (!date) return '—';
  return new Date(date).toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' });
}

function StatusBadge({ value, type }: { value: string; type: 'payment' | 'account' }) {
  const map: Record<string, string> = {
    PAID: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    PENDING: 'bg-amber-100 text-amber-700 border-amber-200',
    FAILED: 'bg-red-100 text-red-700 border-red-200',
    ACTIVATED: 'bg-sky-100 text-sky-700 border-sky-200',
    DEACTIVATED: 'bg-slate-100 text-slate-500 border-slate-200',
  };
  const cls = map[value] ?? 'bg-slate-100 text-slate-500 border-slate-200';
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${cls}`}>
      {value}
    </span>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  sub,
  color,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  sub?: string;
  color: string;
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 flex items-start gap-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${color}`}>
        <Icon size={22} className="text-white" />
      </div>
      <div>
        <p className="text-sm text-slate-500 font-medium">{label}</p>
        <p className="text-2xl font-bold text-slate-800 mt-0.5">{value}</p>
        {sub && <p className="text-xs text-slate-400 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

function ScreenshotModal({ urls, onClose }: { urls: string[]; onClose: () => void }) {
  const [idx, setIdx] = useState(0);
  const total = urls.length;

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setIdx(i => Math.min(i + 1, total - 1));
      if (e.key === 'ArrowLeft') setIdx(i => Math.max(i - 1, 0));
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, total]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative bg-white rounded-2xl shadow-2xl max-w-2xl w-full mx-4 overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <span className="text-sm font-semibold text-slate-700">
            Payment Screenshot{total > 1 ? `s (${idx + 1} / ${total})` : ''}
          </span>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 transition-colors">
            <X size={16} className="text-slate-500" />
          </button>
        </div>
        <div className="relative bg-slate-50 flex items-center justify-center min-h-[320px] max-h-[560px]">
          <img
            src={urls[idx]}
            alt={`Screenshot ${idx + 1}`}
            className="max-h-[520px] max-w-full object-contain p-4"
          />
          {total > 1 && (
            <>
              <button
                onClick={() => setIdx(i => Math.max(i - 1, 0))}
                disabled={idx === 0}
                className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center bg-white/90 rounded-full shadow hover:bg-white disabled:opacity-30 transition"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                onClick={() => setIdx(i => Math.min(i + 1, total - 1))}
                disabled={idx === total - 1}
                className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center bg-white/90 rounded-full shadow hover:bg-white disabled:opacity-30 transition"
              >
                <ChevronRight size={16} />
              </button>
            </>
          )}
        </div>
        <div className="px-5 py-3 border-t border-slate-100 flex justify-end">
          <a
            href={urls[idx]}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs text-sky-600 hover:text-sky-800 font-medium transition-colors"
          >
            Open original <ExternalLink size={11} />
          </a>
        </div>
      </div>
    </div>
  );
}

function LeadDetailModal({ row, onClose }: { row: SalesRecord; onClose: () => void }) {
  const [copied, setCopied] = useState<string | null>(null);

  function copy(text: string, key: string) {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 1500);
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') onClose(); }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const isExternal = row.cluster_name.toUpperCase().includes('EXTERNAL');
  const initials = row.lead_name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase();
  const avatarColors = ['bg-sky-100 text-sky-700','bg-emerald-100 text-emerald-700','bg-amber-100 text-amber-700','bg-rose-100 text-rose-700','bg-teal-100 text-teal-700'];
  const avatarColor = avatarColors[row.lead_name.charCodeAt(0) % avatarColors.length];

  const CopyBtn = ({ text, id }: { text: string; id: string }) => (
    <button
      onClick={() => copy(text, id)}
      className="flex-shrink-0 p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
      title="Copy"
    >
      {copied === id ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
    </button>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 ${avatarColor}`}>
              {initials}
            </div>
            <div>
              <h2 className="font-bold text-slate-800 leading-tight">{row.lead_name}</h2>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className={`inline-flex items-center px-1.5 py-0.5 rounded-full text-xs font-medium border ${isExternal ? 'bg-orange-50 text-orange-600 border-orange-200' : 'bg-emerald-50 text-emerald-600 border-emerald-200'}`}>
                  {isExternal ? 'External' : 'Internal'}
                </span>
                <span className="text-xs text-slate-400">{row.cluster_name.toUpperCase()}</span>
              </div>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 transition-colors">
            <X size={16} className="text-slate-500" />
          </button>
        </div>

        {/* Contact info */}
        <div className="px-6 py-4 space-y-3">
          <div className="flex items-center justify-between gap-3 py-2.5 px-3 rounded-xl bg-slate-50 border border-slate-100">
            <div className="flex items-center gap-2.5 min-w-0">
              <Mail size={14} className="text-slate-400 flex-shrink-0" />
              <div className="min-w-0">
                <p className="text-xs text-slate-400 font-medium mb-0.5">Email</p>
                <p className="text-sm text-slate-700 font-medium truncate">{row.email}</p>
              </div>
            </div>
            <CopyBtn text={row.email} id="email" />
          </div>

          {row.facebook_profile && row.facebook_profile !== 'N/A' && (
            <div className="flex items-center justify-between gap-3 py-2.5 px-3 rounded-xl bg-slate-50 border border-slate-100">
              <div className="flex items-center gap-2.5 min-w-0">
                <Facebook size={14} className="text-slate-400 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs text-slate-400 font-medium mb-0.5">Facebook</p>
                  <p className="text-sm text-slate-700 font-medium truncate">{row.facebook_profile}</p>
                </div>
              </div>
              <CopyBtn text={row.facebook_profile} id="facebook" />
            </div>
          )}
        </div>

        {/* Details grid */}
        <div className="px-6 pb-4 grid grid-cols-2 gap-3">
          {[
            { label: 'Package', value: row.package_avail ?? '—' },
            { label: 'Sales Closer', value: row.sales_closer ?? '—' },
            { label: 'Amount Paid', value: formatCurrency(row.amount_paid) },
            { label: 'Date Paid', value: formatDate(row.date_paid) },
            { label: 'Sales Call Date', value: formatDate(row.sales_call_date) },
            { label: 'Payment Options', value: row.payment_option_used?.join(', ') || '—' },
          ].map(({ label, value }) => (
            <div key={label} className="py-2.5 px-3 rounded-xl bg-slate-50 border border-slate-100">
              <p className="text-xs text-slate-400 font-medium mb-0.5">{label}</p>
              <p className="text-sm text-slate-700 font-semibold">{value}</p>
            </div>
          ))}
        </div>

        {/* Status row */}
        <div className="px-6 pb-5 flex items-center gap-3">
          <div className="flex-1 py-2.5 px-3 rounded-xl bg-slate-50 border border-slate-100 flex flex-col gap-1">
            <p className="text-xs text-slate-400 font-medium">Payment Status</p>
            <StatusBadge value={row.payment_status} type="payment" />
          </div>
          <div className="flex-1 py-2.5 px-3 rounded-xl bg-slate-50 border border-slate-100 flex flex-col gap-1">
            <p className="text-xs text-slate-400 font-medium">Account Status</p>
            <StatusBadge value={row.account_status} type="account" />
          </div>
        </div>

        {/* Footer actions */}
        {(row.payment_screenshot?.length > 0 || row.payment_link_used) && (
          <div className="px-6 pb-5 flex gap-2 border-t border-slate-100 pt-4">
            {row.payment_screenshot?.length > 0 && (
              <button
                onClick={() => { onClose(); }}
                className="flex-1 inline-flex items-center justify-center gap-2 py-2 bg-slate-100 hover:bg-sky-50 hover:text-sky-700 text-slate-600 rounded-xl text-xs font-medium transition-colors border border-slate-200 hover:border-sky-200"
              >
                <Image size={13} />
                {row.payment_screenshot.length > 1 ? `${row.payment_screenshot.length} Screenshots` : 'View Screenshot'}
              </button>
            )}
            {row.payment_link_used && (
              <a
                href={row.payment_link_used}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2 py-2 bg-slate-100 hover:bg-sky-50 hover:text-sky-700 text-slate-600 rounded-xl text-xs font-medium transition-colors border border-slate-200 hover:border-sky-200"
              >
                Payment Link <ExternalLink size={12} />
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function App() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [userType, setUserType] = useState<UserType>('external');

  const [data, setData] = useState<SalesRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [dataSource, setDataSource] = useState<'api' | 'cache' | null>(null);

  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState<'ALL' | 'INTERNAL' | 'AACIO'>('ALL');
  const [paymentFilter, setPaymentFilter] = useState('ALL');
  const [accountFilter, setAccountFilter] = useState('ALL');
  const [clusterFilter, setClusterFilter] = useState('ALL');

  const [sortKey, setSortKey] = useState<SortKey>('lead_name');
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  const [page, setPage] = useState(1);
  const PAGE_SIZE = 15;

  const [screenshots, setScreenshots] = useState<string[] | null>(null);
  const [selectedLead, setSelectedLead] = useState<SalesRecord | null>(null);
  const [showAdminPanel, setShowAdminPanel] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session: s } }) => setSession(s));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) return;
    (async () => {
      const { data: profile, error } = await supabase
        .from('user_profiles')
        .select('user_type')
        .eq('id', session.user.id)
        .maybeSingle();
      if (profile) {
        setUserType(profile.user_type as UserType);
      } else if (!error) {
        // Profile genuinely doesn't exist — create one
        await supabase.from('user_profiles').insert({ id: session.user.id, user_type: 'external' });
        setUserType('external');
      }
      // If error, keep default and don't overwrite existing data
    })();
  }, [session]);

  async function fetchData() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(API_URL, {
        headers: { Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}` },
      });

      if (!res.ok) {
        const body = await res.text();
        throw new Error(`API error ${res.status}: ${body}`);
      }

      const json = await res.json();
      if (!json.status) throw new Error(json.message ?? 'API returned failure');

      setData((json.data ?? []) as SalesRecord[]);
      setDataSource(json.source === 'cache' ? 'cache' : 'api');
      setLastUpdated(new Date());
    } catch (e: any) {
      setError(e.message ?? 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { if (session) fetchData(); }, [session]);

  const clusters = useMemo(() => ['ALL', ...Array.from(new Set(data.map(r => r.cluster_name.toUpperCase()))).sort()], [data]);
  const paymentStatuses = useMemo(() => ['ALL', ...Array.from(new Set(data.map(r => r.payment_status))).sort()], [data]);
  const accountStatuses = useMemo(() => ['ALL', ...Array.from(new Set(data.map(r => r.account_status))).sort()], [data]);

  const filtered = useMemo(() => {
    let rows = data;
    if (userType === 'external') {
      rows = rows.filter(r => r.cluster_name.toUpperCase().includes('EXTERNAL'));
    }
    if (groupFilter === 'AACIO') {
      rows = rows.filter(r => r.cluster_name.toUpperCase().includes('EXTERNAL'));
    } else if (groupFilter === 'INTERNAL') {
      rows = rows.filter(r => !r.cluster_name.toUpperCase().includes('EXTERNAL'));
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      rows = rows.filter(r =>
        r.lead_name.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        (r.sales_closer ?? '').toLowerCase().includes(q) ||
        r.cluster_name.toLowerCase().includes(q)
      );
    }
    if (paymentFilter !== 'ALL') rows = rows.filter(r => r.payment_status === paymentFilter);
    if (accountFilter !== 'ALL') rows = rows.filter(r => r.account_status === accountFilter);
    if (clusterFilter !== 'ALL') rows = rows.filter(r => r.cluster_name.toUpperCase() === clusterFilter);
    return rows;
  }, [data, userType, search, groupFilter, paymentFilter, accountFilter, clusterFilter]);

  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      const av = a[sortKey] ?? '';
      const bv = b[sortKey] ?? '';
      const cmp = String(av).localeCompare(String(bv), undefined, { numeric: true });
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [filtered, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const pageData = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  function handleSort(key: SortKey) {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('asc'); }
    setPage(1);
  }

  function exportCSV() {
    const headers = [
      'Lead Name', 'Email', 'Facebook Profile', 'Sales Call Date',
      'Sales Closer', 'Date Paid', 'Amount Paid', 'Cluster',
      'Payment Status', 'Payment Type', 'Account Status', 'Payment Options', 'Payment Link',
    ];
    const rows = sorted.map(r => [
      r.lead_name,
      r.email,
      r.facebook_profile,
      r.sales_call_date ?? '',
      r.sales_closer ?? '',
      r.date_paid ?? '',
      r.amount_paid,
      r.cluster_name.toUpperCase(),
      r.payment_status,
      paymentTypeLabel(r) ? `${paymentTypeLabel(r)} Payment` : '',
      r.account_status,
      r.payment_option_used.join('; '),
      r.payment_link_used,
    ]);
    const csv = [headers, ...rows]
      .map(row => row.map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sales-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function resetFilters() {
    setSearch('');
    setGroupFilter('ALL');
    setPaymentFilter('ALL');
    setAccountFilter('ALL');
    setClusterFilter('ALL');
    setPage(1);
  }

  const stats = useMemo(() => {
    const paid = filtered.filter(r => r.payment_status === 'PAID');
    const totalRevenue = paid.reduce((s, r) => s + (r.amount_paid ?? 0), 0);
    const activated = filtered.filter(r => r.account_status === 'ACTIVATED').length;
    const clusters = new Set(filtered.map(r => r.cluster_name.toUpperCase())).size;
    return { total: filtered.length, paid: paid.length, totalRevenue, activated, clusters };
  }, [filtered]);

  const SortIcon = ({ col }: { col: SortKey }) => {
    if (sortKey !== col) return <ChevronUp size={12} className="text-slate-300" />;
    return sortDir === 'asc'
      ? <ChevronUp size={12} className="text-sky-500" />
      : <ChevronDown size={12} className="text-sky-500" />;
  };

  const th = (label: string, col: SortKey) => (
    <th
      className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider cursor-pointer select-none hover:text-slate-700 transition-colors"
      onClick={() => handleSort(col)}
    >
      <span className="flex items-center gap-1">{label} <SortIcon col={col} /></span>
    </th>
  );

  if (session === undefined) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <RefreshCw size={20} className="animate-spin text-slate-400" />
      </div>
    );
  }

  if (!session) return <LoginPage />;

  return (
    <>
    {screenshots && <ScreenshotModal urls={screenshots} onClose={() => setScreenshots(null)} />}
    {selectedLead && <LeadDetailModal row={selectedLead} onClose={() => setSelectedLead(null)} />}
    {showAdminPanel && userType === 'admin' && (
      <AdminUsersPanel
        accessToken={session.access_token}
        onClose={() => setShowAdminPanel(false)}
      />
    )}
    <div className="min-h-screen bg-slate-50 font-sans">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-screen-xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-sky-600 flex items-center justify-center">
              <TrendingUp size={18} className="text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-800 leading-none">Sales Report</h1>
              <p className="text-xs text-slate-400 mt-0.5">Signups Overview</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {lastUpdated && (
              <span className="text-xs text-slate-400 hidden sm:inline">
                Updated {lastUpdated.toLocaleTimeString()}
              </span>
            )}
            {dataSource && (
              <span className={`hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${
                dataSource === 'api'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-700 border-amber-200'
              }`}>
                {dataSource === 'api' ? 'Live' : 'Cached'}
              </span>
            )}
            <span className={`hidden sm:inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${
              userType === 'admin'
                ? 'bg-rose-50 text-rose-700 border-rose-200'
                : userType === 'internal'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-orange-50 text-orange-700 border-orange-200'
            }`}>
              {userType === 'admin' ? 'Admin' : userType === 'internal' ? 'Internal' : 'External'}
            </span>
            {userType === 'admin' && (
              <button
                onClick={() => setShowAdminPanel(true)}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-600 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors"
              >
                <Users size={14} />
                <span className="hidden sm:inline">Users</span>
              </button>
            )}
            <button
              onClick={exportCSV}
              disabled={loading || sorted.length === 0}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-emerald-600 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl transition-colors disabled:opacity-50"
            >
              <Download size={14} />
              Export CSV
            </button>
            <button
              onClick={fetchData}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-sky-600 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-xl transition-colors disabled:opacity-50"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              Refresh
            </button>
            <button
              onClick={() => supabase.auth.signOut()}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-500 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors"
            >
              <LogOut size={14} />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-screen-xl mx-auto px-6 py-8 space-y-8">
        {/* Error */}
        {error && (
          <div className="flex items-center gap-3 bg-red-50 border border-red-200 text-red-700 rounded-xl px-5 py-4 text-sm">
            <AlertCircle size={18} className="flex-shrink-0" />
            <span>{error}</span>
            <button onClick={fetchData} className="ml-auto text-red-600 underline font-medium">Retry</button>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard icon={Users} label="Total Signups" value={stats.total.toLocaleString()} color="bg-slate-700" />
          <StatCard icon={DollarSign} label="Total Revenue" value={formatCurrency(stats.totalRevenue)} sub={`${stats.paid} paid`} color="bg-emerald-500" />
          <StatCard icon={CheckCircle} label="Activated Accounts" value={stats.activated.toLocaleString()} sub={`of ${stats.total} total`} color="bg-sky-500" />
          <StatCard icon={Filter} label="Clusters" value={stats.clusters.toLocaleString()} color="bg-orange-500" />
        </div>

        {/* Filters */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <div className="flex flex-wrap gap-3 items-center">
            <div className="relative flex-1 min-w-[200px]">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search by name, email, closer, cluster..."
                value={search}
                onChange={e => { setSearch(e.target.value); setPage(1); }}
                className="w-full pl-9 pr-4 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-300 focus:border-sky-400 transition"
              />
            </div>

            <div className="flex items-center rounded-xl border border-slate-200 bg-white overflow-hidden">
              {(['ALL', 'INTERNAL', 'AACIO'] as const).map((g, i) => (
                <button
                  key={g}
                  onClick={() => { setGroupFilter(g); setClusterFilter('ALL'); setPage(1); }}
                  className={`px-3 py-2.5 text-sm font-medium transition-colors ${
                    i > 0 ? 'border-l border-slate-200' : ''
                  } ${
                    groupFilter === g
                      ? 'bg-sky-600 text-white'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {g === 'ALL' ? 'All' : g}
                </button>
              ))}
            </div>

            <select
              value={clusterFilter}
              onChange={e => { setClusterFilter(e.target.value); setPage(1); }}
              className="px-3 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-300 bg-white text-slate-700"
            >
              {clusters.map(c => <option key={c} value={c}>{c === 'ALL' ? 'All Clusters' : c}</option>)}
            </select>

            <select
              value={paymentFilter}
              onChange={e => { setPaymentFilter(e.target.value); setPage(1); }}
              className="px-3 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-300 bg-white text-slate-700"
            >
              {paymentStatuses.map(s => <option key={s}>{s === 'ALL' ? 'All Payment Status' : s}</option>)}
            </select>

            <select
              value={accountFilter}
              onChange={e => { setAccountFilter(e.target.value); setPage(1); }}
              className="px-3 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-300 bg-white text-slate-700"
            >
              {accountStatuses.map(s => <option key={s}>{s === 'ALL' ? 'All Account Status' : s}</option>)}
            </select>

            {(search || groupFilter !== 'ALL' || paymentFilter !== 'ALL' || accountFilter !== 'ALL' || clusterFilter !== 'ALL') && (
              <button
                onClick={resetFilters}
                className="text-sm text-slate-500 hover:text-slate-700 underline"
              >
                Clear filters
              </button>
            )}
          </div>

          <div className="mt-3 text-xs text-slate-400">
            Showing <span className="font-semibold text-slate-600">{filtered.length}</span> of <span className="font-semibold text-slate-600">{data.length}</span> records
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-24 gap-3 text-slate-400">
              <RefreshCw size={20} className="animate-spin" />
              <span className="text-sm">Loading sales data...</span>
            </div>
          ) : pageData.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-slate-400">
              <Search size={32} className="mb-3 opacity-40" />
              <p className="text-sm">No records match your filters.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b-2 border-slate-100">
                    <th className="px-4 py-3.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider cursor-pointer select-none hover:text-slate-700 transition-colors">
                      <span className="flex items-center gap-1.5">Lead <Info size={11} className="text-slate-300" title="Click a row to view contact details" /></span>
                    </th>
                    {th('Cluster', 'cluster_name')}
                    {th('Package', 'package_avail')}
                    {th('Closer', 'sales_closer')}
                    {th('Amount', 'amount_paid')}
                    {th('Date Paid', 'date_paid')}
                    {th('Payment', 'payment_status')}
                    {th('Account', 'account_status')}
                  </tr>
                </thead>
                <tbody>
                  {pageData.map((row, i) => {
                    const isExternal = row.cluster_name.toUpperCase().includes('EXTERNAL');
                    const initials = row.lead_name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase();
                    const avatarColors = [
                      'bg-sky-100 text-sky-700',
                      'bg-emerald-100 text-emerald-700',
                      'bg-amber-100 text-amber-700',
                      'bg-rose-100 text-rose-700',
                      'bg-violet-100 text-violet-700',
                      'bg-teal-100 text-teal-700',
                    ];
                    const avatarColor = avatarColors[row.lead_name.charCodeAt(0) % avatarColors.length];

                    return (
                      <tr
                        key={i}
                        className={`border-b border-slate-50 hover:bg-sky-50/40 transition-colors group ${i % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'}`}
                      >
                        {/* Lead */}
                        <td className="px-4 py-3.5">
                          <button
                            onClick={() => setSelectedLead(row)}
                            className="flex items-center gap-3 min-w-[200px] text-left w-full hover:opacity-80 transition-opacity"
                          >
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold ${avatarColor}`}>
                              {initials}
                            </div>
                            <div className="min-w-0">
                              <div className="font-semibold text-slate-800 truncate leading-tight group-hover:text-sky-700 transition-colors">{row.lead_name}</div>
                              <div className="text-xs text-slate-400 truncate max-w-[160px] mt-0.5">{row.email}</div>
                              {row.facebook_profile && row.facebook_profile !== 'N/A' && (
                                <div className="text-xs text-slate-400 truncate max-w-[180px] mt-0.5">{row.facebook_profile}</div>
                              )}
                            </div>
                          </button>
                        </td>

                        {/* Cluster + Type */}
                        <td className="px-4 py-3.5">
                          <div className="space-y-1 min-w-[120px]">
                            <div className="text-xs font-semibold text-slate-700 truncate max-w-[150px]">{row.cluster_name.toUpperCase()}</div>
                            {isExternal
                              ? <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-xs font-medium bg-orange-50 text-orange-600 border border-orange-200">External</span>
                              : <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-600 border border-emerald-200">Internal</span>
                            }
                          </div>
                        </td>

                        {/* Package */}
                        <td className="px-4 py-3.5">
                          {row.package_avail
                            ? <span className="inline-flex items-center px-2 py-1 rounded-lg text-xs font-medium bg-sky-50 text-sky-700 border border-sky-200 whitespace-nowrap">{row.package_avail}</span>
                            : <span className="text-slate-300 text-xs">—</span>
                          }
                        </td>

                        {/* Closer */}
                        <td className="px-4 py-3.5">
                          <span className="text-sm text-slate-600 whitespace-nowrap">{row.sales_closer ?? <span className="text-slate-300">—</span>}</span>
                        </td>

                        {/* Amount */}
                        <td className="px-4 py-3.5">
                          <div className="font-bold text-slate-800 whitespace-nowrap tabular-nums">{formatCurrency(row.amount_paid)}</div>
                          <div className="text-xs text-slate-400 mt-0.5">
                            {paymentTypeLabel(row)}
                          </div>
                        </td>

                        {/* Date Paid */}
                        <td className="px-4 py-3.5">
                          <span className="text-sm text-slate-600 whitespace-nowrap">{formatDate(row.date_paid)}</span>
                        </td>

                        {/* Payment Status */}
                        <td className="px-4 py-3.5">
                          <div className="flex flex-col gap-1">
                            <StatusBadge value={row.payment_status} type="payment" />
                            {row.payment_option_used?.length > 0 && (
                              <span className="text-xs text-slate-400 truncate max-w-[100px]">{row.payment_option_used.join(', ')}</span>
                            )}
                          </div>
                        </td>

                        {/* Account Status */}
                        <td className="px-4 py-3.5">
                          <StatusBadge value={row.account_status} type="account" />
                        </td>

                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {!loading && totalPages > 1 && (
            <div className="flex items-center justify-between px-5 py-4 border-t border-slate-100">
              <span className="text-xs text-slate-500">
                Page {page} of {totalPages} &mdash; {sorted.length} records
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setPage(1)}
                  disabled={page === 1}
                  className="px-2 py-1.5 text-xs rounded-lg hover:bg-slate-100 disabled:opacity-30 transition"
                >
                  «
                </button>
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-3 py-1.5 text-xs rounded-lg hover:bg-slate-100 disabled:opacity-30 transition"
                >
                  Prev
                </button>
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  const start = Math.max(1, Math.min(page - 2, totalPages - 4));
                  const p = start + i;
                  return (
                    <button
                      key={p}
                      onClick={() => setPage(p)}
                      className={`px-3 py-1.5 text-xs rounded-lg transition ${p === page ? 'bg-sky-600 text-white font-semibold' : 'hover:bg-slate-100 text-slate-600'}`}
                    >
                      {p}
                    </button>
                  );
                })}
                <button
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="px-3 py-1.5 text-xs rounded-lg hover:bg-slate-100 disabled:opacity-30 transition"
                >
                  Next
                </button>
                <button
                  onClick={() => setPage(totalPages)}
                  disabled={page === totalPages}
                  className="px-2 py-1.5 text-xs rounded-lg hover:bg-slate-100 disabled:opacity-30 transition"
                >
                  »
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
    </>
  );
}
