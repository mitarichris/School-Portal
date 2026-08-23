import type { Student, Department } from '../types';

const LEVEL_ORDER = ['Level 1', 'Level 2', 'Level 3', 'Level 4', 'Level 5'];
const TRADE_ORDER = ['SWD', 'NIT', 'MUP', 'CSA'];

export interface StudentGroup {
  level: string;
  trade: string;
  students: Student[];
}

export function departmentOf(student: Student): Department | null {
  if (student.departmentId && typeof student.departmentId === 'object') return student.departmentId;
  if (student.department && typeof student.department === 'object') return student.department;
  return null;
}

export function groupStudentsByLevelTrade(students: Student[]): StudentGroup[] {
  const map = new Map<string, StudentGroup>();
  for (const s of students) {
    const level = s.level || 'Unassigned';
    const dept = departmentOf(s);
    const trade = dept?.code || dept?.name || 'Unassigned';
    const key = `${level}::${trade}`;
    const group = map.get(key) || { level, trade, students: [] };
    group.students.push(s);
    map.set(key, group);
  }

  return Array.from(map.values()).sort((a, b) => {
    const li = LEVEL_ORDER.indexOf(a.level);
    const lj = LEVEL_ORDER.indexOf(b.level);
    if (li !== lj) return (li === -1 ? 99 : li) - (lj === -1 ? 99 : lj);
    const ti = TRADE_ORDER.indexOf(a.trade);
    const tj = TRADE_ORDER.indexOf(b.trade);
    if (ti !== tj) return (ti === -1 ? 99 : ti) - (tj === -1 ? 99 : tj);
    return a.trade.localeCompare(b.trade);
  });
}
