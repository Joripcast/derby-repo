import { getPrestonBaseUrl, signBridgeRequest } from '@/lib/bridge';

export interface PrestonInternSummary {
  internId: string;
  doneTasks: Array<{ title: string; description?: string }>;
  auditEvents: Array<{ action: string; timestamp?: string }>;
}

export async function fetchPrestonInternSummary(
  internId: string
): Promise<PrestonInternSummary | null> {
  const url = `${getPrestonBaseUrl()}/api/v1/bridge/interns/${encodeURIComponent(internId)}/summary`;
  const headers = signBridgeRequest('', `summary-${internId}-${Date.now()}`, 'DERBY');

  try {
    const res = await fetch(url, {
      method: 'GET',
      headers,
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Partial<PrestonInternSummary>;
    return {
      internId,
      doneTasks: Array.isArray(data.doneTasks) ? data.doneTasks : [],
      auditEvents: Array.isArray(data.auditEvents) ? data.auditEvents : [],
    };
  } catch {
    return null;
  }
}

export function buildDeliverableSection(params: {
  internName: string;
  internEmail: string;
  mentorName: string;
  projectName: string;
  projectVersion: string;
  fallbackTasks: string[];
  prestonSummary: PrestonInternSummary | null;
}): string {
  const tasks =
    params.prestonSummary && params.prestonSummary.doneTasks.length > 0
      ? params.prestonSummary.doneTasks.map((t, i) =>
          t.description
            ? `${i + 1}. **${t.title}** — ${t.description}`
            : `${i + 1}. **${t.title}**`
        )
      : params.fallbackTasks.length > 0
        ? params.fallbackTasks.map((t, i) => `${i + 1}. ${t}`)
        : ['- Belum ada tugas berstatus DONE'];

  const audits =
    params.prestonSummary && params.prestonSummary.auditEvents.length > 0
      ? params.prestonSummary.auditEvents.map(
          (a) => `- \`${a.action}\`${a.timestamp ? ` (${a.timestamp})` : ''}`
        )
      : ['- Tersinkron dari pemicu H-30 PRESTON'];

  return [
    '## Ringkasan Deliverable & Kontribusi',
    `- **Pemagang**: ${params.internName} (${params.internEmail})`,
    `- **Pembimbing**: ${params.mentorName}`,
    `- **Proyek**: ${params.projectName} (${params.projectVersion})`,
    '',
    '### Tugas Selesai (Kanban DONE)',
    ...tasks,
    '',
    '### Jejak Aktivitas (Audit Trail PRESTON)',
    ...audits,
  ].join('\n');
}

export function incrementSemverTag(version: string): string {
  const match = /^v?(\d+)\.(\d+)$/.exec(version.trim());
  if (!match) return `${version}-next`;
  const major = Number(match[1]);
  return `v${major + 1}.0`;
}
