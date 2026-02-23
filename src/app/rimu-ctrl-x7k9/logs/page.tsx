'use client';

import { useState, useEffect } from 'react';

interface AdminLog {
  id: string;
  email: string;
  ipAddress: string;
  userAgent: string | null;
  success: boolean;
  reason: string | null;
  createdAt: string;
}

export default function AdminLogsPage() {
  const [hasAccess, setHasAccess] = useState(false);
  const [logs, setLogs] = useState<AdminLog[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const limit = 20;

  useEffect(() => {
    if (hasAccess) {
      fetchLogs();
    }
  }, [page, hasAccess]);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/logs?limit=${limit}&offset=${page * limit}`, {
        credentials: 'include',
      });
      const data = await res.json();
      setLogs(data.logs || []);
      setTotal(data.total || 0);
    } catch (error) {
      console.error('Failed to fetch logs:', error);
    } finally {
      setLoading(false);
    }
  };

  const clearOldLogs = async (days: number) => {
    if (!confirm(`Supprimer les logs de plus de ${days} jours ?`)) return;

    try {
      const res = await fetch(`/api/admin/logs?olderThanDays=${days}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const data = await res.json();
      if (res.ok) {
        alert(data.message || `${data.deleted} logs supprimés`);
        fetchLogs();
      } else {
        alert(`Erreur: ${data.error || 'Échec de la suppression'}`);
      }
    } catch (error) {
      console.error('Failed to delete logs:', error);
      alert('Erreur lors de la suppression des logs');
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  const totalPages = Math.ceil(total / limit);

  // Access gate page
  if (!hasAccess) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-8 max-w-md w-full text-center">
          <div className="w-16 h-16 bg-[#3A80A3]/10 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="w-8 h-8 text-[#3A80A3]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">Logs de Securite</h1>
          <p className="text-gray-400 mb-6">
            Cette section contient les logs de connexion admin sensibles.
            Cliquez sur le bouton ci-dessous pour acceder aux logs.
          </p>
          <button
            onClick={() => setHasAccess(true)}
            className="w-full bg-[#3A80A3] hover:bg-[#4a9bc4] text-white font-medium px-6 py-3 rounded-lg transition-colors"
          >
            Acceder aux logs
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Logs Admin</h1>
          <p className="text-gray-400 mt-1">
            Historique des tentatives de connexion admin ({total} total)
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => clearOldLogs(7)}
            className="px-4 py-2 bg-yellow-500/10 text-yellow-500 rounded-lg hover:bg-yellow-500/20 transition-colors"
          >
            Supprimer +7 jours
          </button>
          <button
            onClick={() => clearOldLogs(30)}
            className="px-4 py-2 bg-red-500/10 text-red-500 rounded-lg hover:bg-red-500/20 transition-colors"
          >
            Supprimer +30 jours
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4">
          <div className="text-2xl font-bold text-green-500">
            {logs.filter((l) => l.success).length}
          </div>
          <div className="text-gray-400 text-sm">Connexions reussies (page)</div>
        </div>
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4">
          <div className="text-2xl font-bold text-red-500">
            {logs.filter((l) => !l.success).length}
          </div>
          <div className="text-gray-400 text-sm">Tentatives echouees (page)</div>
        </div>
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4">
          <div className="text-2xl font-bold text-white">
            {new Set(logs.map((l) => l.ipAddress)).size}
          </div>
          <div className="text-gray-400 text-sm">IPs uniques (page)</div>
        </div>
      </div>

      {/* Logs Table */}
      <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl overflow-hidden">
        <table className="w-full">
          <thead className="bg-[#111111]">
            <tr>
              <th className="text-left py-3 px-4 text-gray-400 font-medium">Date</th>
              <th className="text-left py-3 px-4 text-gray-400 font-medium">Email</th>
              <th className="text-left py-3 px-4 text-gray-400 font-medium">IP</th>
              <th className="text-left py-3 px-4 text-gray-400 font-medium">Status</th>
              <th className="text-left py-3 px-4 text-gray-400 font-medium">Raison</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#2a2a2a]">
            {loading ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-gray-400">
                  Chargement...
                </td>
              </tr>
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-gray-400">
                  Aucun log trouve
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id} className="hover:bg-[#222222]">
                  <td className="py-3 px-4 text-gray-300 text-sm font-mono">
                    {formatDate(log.createdAt)}
                  </td>
                  <td className="py-3 px-4 text-white">{log.email}</td>
                  <td className="py-3 px-4">
                    <code className="bg-[#111111] text-[#3A80A3] px-2 py-1 rounded text-sm">
                      {log.ipAddress}
                    </code>
                  </td>
                  <td className="py-3 px-4">
                    {log.success ? (
                      <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-500/10 text-green-500 rounded-full text-sm">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        Succes
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-1 bg-red-500/10 text-red-500 rounded-full text-sm">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                        Echec
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-gray-400 text-sm">
                    {log.reason === 'wrong_password' ? 'Mot de passe incorrect' : log.reason || '-'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 bg-[#111111] border-t border-[#2a2a2a]">
            <div className="text-sm text-gray-400">
              Page {page + 1} sur {totalPages}
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={page === 0}
                className="px-3 py-1 bg-[#2a2a2a] text-white rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-[#3a3a3a]"
              >
                Precedent
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                disabled={page >= totalPages - 1}
                className="px-3 py-1 bg-[#2a2a2a] text-white rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-[#3a3a3a]"
              >
                Suivant
              </button>
            </div>
          </div>
        )}
      </div>

      {/* User Agent Details */}
      {logs.length > 0 && (
        <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl p-4">
          <h3 className="text-white font-medium mb-3">Details User-Agent (dernier log)</h3>
          <code className="text-xs text-gray-400 break-all">
            {logs[0]?.userAgent || 'Non disponible'}
          </code>
        </div>
      )}
    </div>
  );
}
