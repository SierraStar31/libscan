import { serverJson } from "@/lib/api";

export type Period = 7 | 30 | 90;

export type DashboardData = {
  generatedAt: string;
  collection: {
    titles: number;
    copiesInCirculation: number;
    available: number;
    borrowed: number;
    reserved: number;
    lost: number;
  };
  circulation: {
    activeLoans: number;
    overdue: number;
    dueToday: number;
    borrowedToday: number;
    returnedToday: number;
  };
  fines: {
    unpaidTotal: number;
    unpaidCount: number;
    membersWithUnpaid: number;
    paidLast7DaysTotal: number;
  };
  reservations: { waiting: number; ready: number; readyExpiringIn24h: number };
  members: {
    active: number;
    pending: number;
    inactive: number;
    newLast7Days: number;
  } | null;
  attention: {
    overdue: Array<{
      id: string;
      member: string;
      nim: string | null;
      title: string;
      daysLate: number;
      estimatedFine: number;
    }>;
    dueToday: Array<{
      id: string;
      member: string;
      nim: string | null;
      title: string;
    }>;
    expiring: Array<{ id: string; title: string; expiresAt: string | null }>;
  };
  trend: Array<{ date: string; borrowed: number; returned: number }>;
  topBooks: Array<{ title: string; author: string; count: number }>;
  mostReserved: Array<{
    bookId: string;
    title: string;
    waiting: number;
    copies: number;
  }>;
};

export async function getDashboard(
  period: Period,
  includeMembers: boolean,
): Promise<DashboardData> {
  const data = await serverJson<DashboardData>(
    `/api/admin/dashboard/summary?period=${period}&includeMembers=${includeMembers}`,
  );
  if (data) return data;

  return {
    generatedAt: new Date().toISOString(),
    collection: {
      titles: 0,
      copiesInCirculation: 0,
      available: 0,
      borrowed: 0,
      reserved: 0,
      lost: 0,
    },
    circulation: {
      activeLoans: 0,
      overdue: 0,
      dueToday: 0,
      borrowedToday: 0,
      returnedToday: 0,
    },
    fines: {
      unpaidTotal: 0,
      unpaidCount: 0,
      membersWithUnpaid: 0,
      paidLast7DaysTotal: 0,
    },
    reservations: { waiting: 0, ready: 0, readyExpiringIn24h: 0 },
    members: null,
    attention: { overdue: [], dueToday: [], expiring: [] },
    trend: [],
    topBooks: [],
    mostReserved: [],
  };
}
