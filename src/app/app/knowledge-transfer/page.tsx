'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  BookMarked,
  CheckCircle2,
  ExternalLink,
  FileText,
  Plus,
  Search,
  ThumbsUp,
  X,
} from 'lucide-react';

interface KnowledgeTransferItem {
  id: string;
  code: string;
  title: string;
  summary: string;
  contentMd: string;
  docType: 'RESEARCH_PAPER' | 'TECH_ARTICLE' | 'PROJECT_REPORT' | 'SOP_CASE_STUDY';
  status: 'DRAFT' | 'PENDING_REVIEW' | 'PUBLISHED';
  cohortTrack: 'GSI_REGULER' | 'MBKM' | 'KEMNAKER' | null;
  cohortBatch: string | null;
  tags: string[];
  externalUrl: string | null;
  upvotes: number;
  publishedAt: string | null;
  createdAt: string;
  author: { id: string; name: string; email: string; role: string };
  reviewer: { id: string; name: string; role: string } | null;
  division: { id: string; code: string; name: string; hexColor: string } | null;
}

const DOC_TYPE_LABELS: Record<KnowledgeTransferItem['docType'], string> = {
  RESEARCH_PAPER: 'Hasil Penelitian',
  TECH_ARTICLE: 'Best Practice & Artikel',
  PROJECT_REPORT: 'Laporan Magang & Proyek',
  SOP_CASE_STUDY: 'Studi Kasus & SOP',
};

const GSI_DIVISIONS = [
  { code: 'DS', name: 'Digital Solution' },
  { code: 'FAT', name: 'Finance, Accounting & Tax' },
  { code: 'HCGA', name: 'Human Capital & General Affairs' },
  { code: 'MKT', name: 'Marketing' },
  { code: 'MS', name: 'Maintenance Service' },
  { code: 'PS', name: 'Procurement & Support' },
  { code: 'SCS', name: 'Supply Chain Solution' },
] as const;

export default function KnowledgeTransferPage() {
  const [items, setItems] = useState<KnowledgeTransferItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [docType, setDocType] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [divisionCode, setDivisionCode] = useState('');
  const [cohortTrack, setCohortTrack] = useState('');
  const [selected, setSelected] = useState<KnowledgeTransferItem | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [canReview, setCanReview] = useState(false);

  const [formTitle, setFormTitle] = useState('');
  const [formSummary, setFormSummary] = useState('');
  const [formContent, setFormContent] = useState('');
  const [formDocType, setFormDocType] =
    useState<KnowledgeTransferItem['docType']>('RESEARCH_PAPER');
  const [formDivision, setFormDivision] = useState('DS');
  const [formTrack, setFormTrack] = useState('MBKM');
  const [formBatch, setFormBatch] = useState('Batch 2026-Q4');
  const [formTags, setFormTags] = useState('');
  const [formUrl, setFormUrl] = useState('');

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (docType) params.set('docType', docType);
      if (statusFilter) params.set('status', statusFilter);
      if (divisionCode) params.set('divisionCode', divisionCode);
      if (cohortTrack) params.set('cohortTrack', cohortTrack);

      const res = await fetch(`/api/v1/knowledge-transfers?${params.toString()}`);
      if (res.status === 401) {
        setError('Silakan login terlebih dahulu untuk mengakses Repositori Knowledge Transfer.');
        setItems([]);
        return;
      }
      const data = (await res.json()) as { items?: KnowledgeTransferItem[]; error?: string };
      if (!res.ok) {
        throw new Error(data.error ?? 'Gagal memuat daftar dokumen');
      }
      setItems(data.items ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan jaringan');
    } finally {
      setLoading(false);
    }
  }, [q, docType, statusFilter, divisionCode, cohortTrack]);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  useEffect(() => {
    fetch('/api/auth/me', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const user = data?.user;
        if (!user) return;
        if (['MENTOR', 'HC_ADMIN', 'SUPER_ADMIN'].includes(String(user.role || ''))) {
          setCanReview(true);
        }
        if (
          user.divisionCode &&
          GSI_DIVISIONS.some((d) => d.code === user.divisionCode)
        ) {
          setFormDivision(user.divisionCode);
        }
      })
      .catch(() => {});
  }, []);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const tags = formTags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      const res = await fetch('/api/v1/knowledge-transfers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: formTitle,
          summary: formSummary,
          contentMd: formContent,
          docType: formDocType,
          divisionCode: formDivision || undefined,
          cohortTrack: formTrack || undefined,
          cohortBatch: formBatch || undefined,
          tags,
          externalUrl: formUrl.trim() || undefined,
        }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error ?? 'Gagal menyimpan dokumen Knowledge Transfer');
      }
      setShowCreate(false);
      setFormTitle('');
      setFormSummary('');
      setFormContent('');
      setFormTags('');
      setFormUrl('');
      await loadItems();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan dokumen');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpvote(id: string) {
    const res = await fetch(`/api/v1/knowledge-transfers/${id}/upvote`, {
      method: 'POST',
    });
    if (res.ok) {
      const updated = (await res.json()) as { id: string; upvotes: number };
      setItems((prev) =>
        prev.map((it) => (it.id === id ? { ...it, upvotes: updated.upvotes } : it))
      );
      if (selected?.id === id) {
        setSelected((prev) => (prev ? { ...prev, upvotes: updated.upvotes } : null));
      }
    }
  }

  async function handleVerify(id: string) {
    const res = await fetch(`/api/v1/knowledge-transfers/${id}/verify`, {
      method: 'POST',
    });
    if (res.ok) {
      const data = (await res.json()) as { item: KnowledgeTransferItem };
      setItems((prev) => prev.map((it) => (it.id === id ? data.item : it)));
      if (selected?.id === id) setSelected(data.item);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      <main className="wrap py-8 space-y-6">
        <div className="no-print flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/app"
            className="inline-flex items-center gap-2 text-sm text-[var(--ink-muted)] hover:text-[var(--ink)]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Kembali ke Ruang Kerja</span>
          </Link>

          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="btn-primary inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Kirim Riset / Best Practice</span>
          </button>
        </div>

        <div className="space-y-1.5">
          <span className="font-mono-tech text-xs text-[var(--accent)]">
            PUSAT PEMBELAJARAN &amp; KNOWLEDGE TRANSFER LINTAS DIVISI PT GSI
          </span>
          <h1 className="text-2xl font-bold">
            Best Practice Pemagang, Ringkasan Riset &amp; Laporan Magang
          </h1>
          <p className="text-sm text-[var(--ink-muted)]">
            Terbuka untuk seluruh karyawan dan pemagang di semua departemen (DS, FAT, HCGA, MKT, MS, PS, SCS) untuk mempelajari best practice serta mengumpulkan ringkasan penelitian maupun dokumen laporan magang.
          </p>
        </div>

        {/* Quick Division Pills */}
        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setDivisionCode('')}
            className={`rounded-full px-3 py-1 text-xs font-semibold border transition cursor-pointer ${
              divisionCode === ''
                ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                : 'border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--ink-muted)] hover:border-[var(--accent)]'
            }`}
          >
            Semua Divisi
          </button>
          {GSI_DIVISIONS.map((d) => (
            <button
              key={d.code}
              type="button"
              onClick={() => setDivisionCode(divisionCode === d.code ? '' : d.code)}
              className={`rounded-full px-3 py-1 text-xs font-semibold border transition cursor-pointer ${
                divisionCode === d.code
                  ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                  : 'border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--ink-muted)] hover:border-[var(--accent)]'
              }`}
              title={d.name}
            >
              {d.code} · {d.name}
            </button>
          ))}
        </div>

        {/* Filter Bar */}
        <section className="no-print bento-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="lg:col-span-2 relative">
            <Search className="h-4 w-4 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari judul, kode KT, ringkasan, atau tag..."
              className="w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg)] pl-9 pr-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
            />
          </div>

          <select
            value={docType}
            onChange={(e) => setDocType(e.target.value)}
            className="rounded-[10px] border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
          >
            <option value="">Semua Jenis Dokumen</option>
            <option value="RESEARCH_PAPER">Hasil Penelitian</option>
            <option value="TECH_ARTICLE">Best Practice &amp; Artikel</option>
            <option value="PROJECT_REPORT">Laporan Magang &amp; Proyek</option>
            <option value="SOP_CASE_STUDY">Studi Kasus &amp; SOP</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-[10px] border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
          >
            <option value="">Semua Status</option>
            <option value="PUBLISHED">PUBLISHED (Terverifikasi)</option>
            <option value="PENDING_REVIEW">PENDING_REVIEW</option>
          </select>

          <select
            value={divisionCode}
            onChange={(e) => setDivisionCode(e.target.value)}
            className="rounded-[10px] border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
          >
            <option value="">Semua Divisi</option>
            {GSI_DIVISIONS.map((d) => (
              <option key={d.code} value={d.code}>
                {d.code} — {d.name}
              </option>
            ))}
          </select>

          <select
            value={cohortTrack}
            onChange={(e) => setCohortTrack(e.target.value)}
            className="rounded-[10px] border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
          >
            <option value="">Semua Jalur</option>
            <option value="GSI_REGULER">GSI_REGULER</option>
            <option value="MBKM">MBKM</option>
            <option value="KEMNAKER">KEMNAKER</option>
          </select>
        </section>

        {error && (
          <div className="rounded-[12px] border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-300">
            {error}
          </div>
        )}

        {loading ? (
          <div className="bento-card p-8 text-center text-sm text-[var(--ink-muted)]">
            Memuat repositori Knowledge Transfer...
          </div>
        ) : items.length === 0 ? (
          <div className="bento-card p-8 text-center text-sm text-[var(--ink-muted)]">
            Belum ada dokumen Knowledge Transfer yang cocok dengan filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {items.map((item) => (
              <article key={item.id} className="bento-card p-6 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-tech rounded bg-[var(--bg)] px-2.5 py-0.5 text-xs font-bold text-[var(--accent)]">
                        {item.code}
                      </span>
                      <span className="rounded-full border border-[var(--border)] px-2.5 py-0.5 text-xs font-medium">
                        {DOC_TYPE_LABELS[item.docType]}
                      </span>
                      {item.division && (
                        <span
                          className="font-mono-tech rounded-full px-2.5 py-0.5 text-xs font-semibold text-white"
                          style={{ backgroundColor: item.division.hexColor }}
                        >
                          {item.division.code}
                        </span>
                      )}
                    </div>

                    {item.status === 'PUBLISHED' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                        <BadgeCheck className="h-3.5 w-3.5" />
                        PUBLISHED
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
                        {item.status}
                      </span>
                    )}
                  </div>

                  <h2 className="text-lg font-bold leading-snug">{item.title}</h2>
                  <p className="text-sm text-[var(--ink-muted)]">{item.summary}</p>

                  {item.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {item.tags.map((tag) => (
                        <span
                          key={tag}
                          className="font-mono-tech rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 text-[11px] text-[var(--ink-muted)]"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="text-[var(--ink-muted)]">
                    Oleh <strong className="text-[var(--ink)]">{item.author.name}</strong>
                    {item.cohortTrack ? ` · ${item.cohortTrack}` : ''}
                  </div>

                  <div className="no-print flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleUpvote(item.id)}
                      className="inline-flex items-center gap-1 rounded-[8px] border border-[var(--border)] px-2.5 py-1 hover:border-[var(--accent)] cursor-pointer"
                    >
                      <ThumbsUp className="h-3.5 w-3.5 text-[var(--accent)]" />
                      <span className="font-mono-tech">{item.upvotes}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelected(item)}
                      className="inline-flex items-center gap-1 rounded-[8px] border border-[var(--border)] px-2.5 py-1 font-semibold hover:border-[var(--accent)] cursor-pointer"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>Baca</span>
                    </button>

                    {canReview && item.status !== 'PUBLISHED' && (
                      <button
                        type="button"
                        onClick={() => void handleVerify(item.id)}
                        className="inline-flex items-center gap-1 rounded-[8px] bg-emerald-600 px-2.5 py-1 font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Publikasikan</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Detail Modal */}
        {selected && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-[16px] border border-[var(--border)] bg-[var(--surface-elevated)] p-6 space-y-4 shadow-2xl">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <span className="font-mono-tech text-xs font-bold text-[var(--accent)]">
                    {selected.code} · {DOC_TYPE_LABELS[selected.docType]}
                  </span>
                  <h2 className="text-xl font-bold">{selected.title}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="rounded-lg p-1.5 hover:bg-[var(--bg)] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="rounded-[12px] border border-[var(--border)] bg-[var(--bg)] p-4 text-sm whitespace-pre-wrap leading-relaxed">
                {selected.contentMd}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border)] text-xs">
                <span className="text-[var(--ink-muted)]">
                  Penulis: <strong className="text-[var(--ink)]">{selected.author.name}</strong>
                  {selected.reviewer ? ` · Diverifikasi oleh ${selected.reviewer.name}` : ''}
                </span>
                {selected.externalUrl && (
                  <a
                    href={selected.externalUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold text-[var(--accent)] hover:underline"
                  >
                    <BookMarked className="h-3.5 w-3.5" />
                    <span>Buka Lampiran / Repo</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Create Modal */}
        {showCreate && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <form
              onSubmit={(e) => void handleCreate(e)}
              className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-[16px] border border-[var(--border)] bg-[var(--surface-elevated)] p-6 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold">Unggah Dokumen Knowledge Transfer</h2>
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="rounded-lg p-1.5 hover:bg-[var(--bg)] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-3 text-sm">
                <div>
                  <label className="block font-semibold mb-1">Judul Dokumen / Riset</label>
                  <input
                    required
                    minLength={5}
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder="Contoh: Riset Optimasi Query PostgreSQL untuk Dashboard KPI"
                    className="w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg)] px-3 py-2"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Jenis Output</label>
                    <select
                      value={formDocType}
                      onChange={(e) =>
                        setFormDocType(e.target.value as KnowledgeTransferItem['docType'])
                      }
                      className="w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg)] px-3 py-2"
                    >
                      <option value="RESEARCH_PAPER">Hasil Penelitian</option>
                      <option value="TECH_ARTICLE">Best Practice &amp; Artikel</option>
                      <option value="PROJECT_REPORT">Laporan Magang &amp; Proyek</option>
                      <option value="SOP_CASE_STUDY">Studi Kasus &amp; SOP</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Divisi</label>
                    <select
                      value={formDivision}
                      onChange={(e) => setFormDivision(e.target.value)}
                      className="w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg)] px-3 py-2"
                    >
                      {GSI_DIVISIONS.map((d) => (
                        <option key={d.code} value={d.code}>
                          {d.code} — {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Jalur Kohort</label>
                    <select
                      value={formTrack}
                      onChange={(e) => setFormTrack(e.target.value)}
                      className="w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg)] px-3 py-2"
                    >
                      <option value="MBKM">MBKM</option>
                      <option value="GSI_REGULER">GSI_REGULER</option>
                      <option value="KEMNAKER">KEMNAKER</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Batch</label>
                    <input
                      value={formBatch}
                      onChange={(e) => setFormBatch(e.target.value)}
                      placeholder="Batch 2026-Q4"
                      className="w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg)] px-3 py-2"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold mb-1">Ringkasan Eksekutif</label>
                  <textarea
                    required
                    minLength={10}
                    rows={2}
                    value={formSummary}
                    onChange={(e) => setFormSummary(e.target.value)}
                    placeholder="Ringkasan singkat tujuan, temuan, dan dampak proyek..."
                    className="w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg)] px-3 py-2"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">Isi Artikel / Catatan Riset (Markdown)</label>
                  <textarea
                    required
                    minLength={15}
                    rows={5}
                    value={formContent}
                    onChange={(e) => setFormContent(e.target.value)}
                    placeholder="## Latar Belakang&#10;...&#10;## Hasil & Rekomendasi&#10;..."
                    className="w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-mono-tech text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Tag (pisahkan koma)</label>
                    <input
                      value={formTags}
                      onChange={(e) => setFormTags(e.target.value)}
                      placeholder="nextjs, postgres, riset"
                      className="w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg)] px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">URL Lampiran / Git</label>
                    <input
                      type="url"
                      value={formUrl}
                      onChange={(e) => setFormUrl(e.target.value)}
                      placeholder="https://git.gsi.co.id/..."
                      className="w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg)] px-3 py-2"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="rounded-[10px] border border-[var(--border)] px-4 py-2 text-sm cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary px-4 py-2 text-sm font-semibold cursor-pointer disabled:opacity-60"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan Output'}
                </button>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
