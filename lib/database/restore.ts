import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';

export const TABLES = [
  'users',
  'coachings',
  'courses',
  'sections',
  'lessons',
  'coupons',
  'enrollments',
  'couponUsages',
  'progresses',
  'notes',
  'wishlists',
  'reviews',
  'quizzes',
  'quizQuestions',
  'quizOptions',
  'quizAttempts',
  'quizAnswers',
  'assignments',
  'assignmentSubmissions',
  'payments',
  'certificates',
  'announcements',
  'notifications',
] as const;

export type BackupData = {
  application: string;
  database: string;
  backupType: string;
  backupVersion: number;
  exportedAt: string;
  exportedAtIndia: string;
  timezone: string;
  totalTables: number;
  totalRecords: number;
  tables: Record<string, unknown[]>;
};

const DELETE_ORDER = [
  'quizAnswer',
  'quizAttempt',
  'quizOption',
  'quizQuestion',
  'quiz',
  'progress',
  'note',
  'wishlist',
  'review',
  'assignmentSubmission',
  'certificate',
  'couponUsage',
  'payment',
  'notification',
  'announcement',
  'assignment',
  'lesson',
  'section',
  'enrollment',
  'coupon',
  'course',
  'coaching',
  'user',
] as const;

const INSERT_ORDER = [
  'user',
  'coaching',
  'course',
  'section',
  'lesson',
  'coupon',
  'enrollment',
  'couponUsage',
  'progress',
  'note',
  'wishlist',
  'review',
  'quiz',
  'quizQuestion',
  'quizOption',
  'quizAttempt',
  'quizAnswer',
  'assignment',
  'assignmentSubmission',
  'payment',
  'certificate',
  'announcement',
  'notification',
] as const;

const MODEL_TO_TABLE: Record<string, string> = {
  user: 'users',
  coaching: 'coachings',
  course: 'courses',
  section: 'sections',
  lesson: 'lessons',
  coupon: 'coupons',
  enrollment: 'enrollments',
  couponUsage: 'couponUsages',
  progress: 'progresses',
  note: 'notes',
  wishlist: 'wishlists',
  review: 'reviews',
  quiz: 'quizzes',
  quizQuestion: 'quizQuestions',
  quizOption: 'quizOptions',
  quizAttempt: 'quizAttempts',
  quizAnswer: 'quizAnswers',
  assignment: 'assignments',
  assignmentSubmission: 'assignmentSubmissions',
  payment: 'payments',
  certificate: 'certificates',
  announcement: 'announcements',
  notification: 'notifications',
};

const DATE_FIELDS: Record<string, string[]> = {
  user: ['createdAt', 'updatedAt', 'otpExpiry'],
  coaching: ['createdAt', 'updatedAt'],
  course: ['createdAt', 'updatedAt'],
  section: ['createdAt', 'updatedAt'],
  lesson: ['createdAt', 'updatedAt'],
  coupon: ['startsAt', 'expiresAt', 'createdAt', 'updatedAt'],
  enrollment: ['createdAt', 'updatedAt'],
  couponUsage: ['createdAt'],
  progress: ['completedAt', 'updatedAt'],
  note: ['createdAt', 'updatedAt'],
  wishlist: ['createdAt'],
  review: ['createdAt', 'updatedAt'],
  quiz: ['createdAt', 'updatedAt'],
  quizQuestion: ['createdAt'],
  quizAttempt: ['startedAt', 'submittedAt'],
  assignment: ['dueDate', 'createdAt', 'updatedAt'],
  assignmentSubmission: ['submittedAt', 'gradedAt'],
  payment: ['paidAt', 'createdAt', 'updatedAt'],
  certificate: ['issuedAt'],
  announcement: ['createdAt', 'updatedAt'],
  notification: ['createdAt'],
};

export function validateBackup(
  data: unknown
): { valid: true; data: BackupData } | { valid: false; message: string } {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { valid: false, message: 'Invalid backup structure.' };
  }

  const backup = data as Record<string, unknown>;

  if (backup.application !== 'UpSkills') {
    return { valid: false, message: 'Invalid application name.' };
  }

  if (backup.backupType !== 'FULL_DATABASE') {
    return { valid: false, message: 'This is not a full database backup.' };
  }

  if (backup.backupVersion !== 2) {
    return { valid: false, message: 'Unsupported backup version.' };
  }

  if (!backup.tables || typeof backup.tables !== 'object' || Array.isArray(backup.tables)) {
    return { valid: false, message: 'Backup tables are missing.' };
  }

  const tables = backup.tables as Record<string, unknown>;

  for (const table of TABLES) {
    if (!Array.isArray(tables[table])) {
      return {
        valid: false,
        message: `Missing or invalid table: ${table}`,
      };
    }
  }

  const extraTables = Object.keys(tables).filter(
    table => !TABLES.includes(table as (typeof TABLES)[number])
  );

  if (extraTables.length > 0) {
    return {
      valid: false,
      message: `Unexpected tables: ${extraTables.join(', ')}`,
    };
  }

  const totalRecords = TABLES.reduce((sum, table) => sum + (tables[table] as unknown[]).length, 0);

  if (backup.totalTables !== TABLES.length || backup.totalRecords !== totalRecords) {
    return {
      valid: false,
      message: 'Backup record count does not match its contents.',
    };
  }

  return {
    valid: true,
    data: backup as unknown as BackupData,
  };
}

function prepareRecords(model: string, records: unknown[]): Record<string, unknown>[] {
  const dateFields = DATE_FIELDS[model] || [];

  return records.map(record => {
    if (!record || typeof record !== 'object' || Array.isArray(record)) {
      throw new Error(`Invalid record found in ${model}.`);
    }

    const item = { ...(record as Record<string, unknown>) };

    for (const field of dateFields) {
      const value = item[field];

      if (value === null || value === undefined) continue;

      const date = new Date(value as string);

      if (Number.isNaN(date.getTime())) {
        throw new Error(`Invalid date in ${model}.${field}`);
      }

      item[field] = date;
    }

    return item;
  });
}

export async function restoreDatabase(backup: BackupData) {
  const counts: Record<string, number> = {};

  await prisma.$transaction(
    async (tx: Prisma.TransactionClient) => {
      const db = tx as any;

      // 1. Delete all existing records.
      for (const model of DELETE_ORDER) {
        await db[model].deleteMany({});
      }

      // 2. Insert all backup records.
      for (const model of INSERT_ORDER) {
        const table = MODEL_TO_TABLE[model];
        const records = backup.tables[table];

        const prepared = prepareRecords(model, records);

        // Insert in batches to avoid excessively large queries.
        for (let i = 0; i < prepared.length; i += 500) {
          const batch = prepared.slice(i, i + 500);

          await db[model].createMany({
            data: batch,
          });
        }

        counts[table] = prepared.length;
      }
    },
    {
      maxWait: 15000,
      timeout: 300000,
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    }
  );

  return {
    success: true,
    totalRecords: Object.values(counts).reduce((sum, count) => sum + count, 0),
    counts,
  };
}
