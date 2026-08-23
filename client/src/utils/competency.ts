import type { ResultStatus } from '../types';

export const computeCompetency = (score?: number | null, maxScore?: number | null): ResultStatus | null => {
  if (score === undefined || score === null) return null;
  const total = maxScore && maxScore > 0 ? maxScore : 100;
  const pct = (score / total) * 100;
  if (pct > 80) return 'COMPETENT';
  if (pct >= 70) return 'GOOD';
  return 'NOT_YET_COMPETENT';
};

export const isPassed = (status: ResultStatus | null | undefined): boolean =>
  status === 'GOOD' || status === 'COMPETENT';

export const competencyMeta = (status: ResultStatus | null | undefined): { label: string; classes: string } => {
  switch (status) {
    case 'COMPETENT':
      return { label: 'COMPETENT', classes: 'bg-emerald-100 text-emerald-700' };
    case 'GOOD':
      return { label: 'GOOD', classes: 'bg-blue-100 text-blue-700' };
    case 'NOT_YET_COMPETENT':
      return { label: 'NOT YET COMPETENT', classes: 'bg-red-100 text-red-700' };
    case 'PENDING':
      return { label: 'PENDING', classes: 'bg-slate-100 text-slate-700' };
    default:
      return { label: '-', classes: 'bg-slate-100 text-slate-400' };
  }
};
