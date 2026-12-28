/**
 * المنطق المساعد · التصميم والطباعة والشهادات والبطاقات
 * أبرز الصادرات: BatchCertificateRecipient، parseBatchCertificateRecipients، buildRecipientsTextFromAttendance
 */
import type { AttendanceSheetRow } from '../activities/attendanceSheet';

export interface BatchCertificateRecipient {
  id: string;
  recipientName: string;
  customRole?: string;
}

/**
 * Parses a pasted list of certificate recipients.
 * Supports one recipient per line, optionally with `Name | Reason` or `Name — Reason` or CSV `Name, Reason`.
 */
export function parseBatchCertificateRecipients(rawInput: string): BatchCertificateRecipient[] {
  const lines = rawInput
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length >= 2);

  const seen = new Set<string>();
  const results: BatchCertificateRecipient[] = [];

  lines.forEach((line, index) => {
    const cleaned = line.replace(/^\d+[.)-]\s*/, '').trim();
    if (!cleaned) return;

    let name = cleaned;
    let customRole: string | undefined;

    if (cleaned.includes('|')) {
      const [partName, ...rest] = cleaned.split('|');
      name = partName.trim();
      const role = rest.join('|').trim();
      if (role) customRole = role;
    } else if (cleaned.includes('—')) {
      const [partName, ...rest] = cleaned.split('—');
      name = partName.trim();
      const role = rest.join('—').trim();
      if (role) customRole = role;
    } else if (cleaned.includes(',')) {
      const [partName, ...rest] = cleaned.split(',');
      name = partName.trim();
      const role = rest.join(',').trim();
      if (role) customRole = role;
    }

    if (name.length < 2) return;
    const normKey = name.toLowerCase();
    if (seen.has(normKey)) return;
    seen.add(normKey);

    results.push({
      id: `cert-rec-${index + 1}`,
      recipientName: name,
      customRole,
    });
  });

  return results;
}

export function buildRecipientsTextFromAttendance(
  rows: readonly AttendanceSheetRow[]
): string {
  const presentNames = rows
    .filter((row) => row.name.trim().length >= 2 && row.status !== 'غائب')
    .map((row) => row.name.trim());
  const unique = Array.from(new Set(presentNames));
  return unique.join('\n');
}
