import { NextRequest, NextResponse } from 'next/server';

import { requireDatabaseAdmin } from '@/lib/database/admin-guard';

import { validateBackup, restoreDatabase } from '@/lib/database/restore';

export const runtime = 'nodejs';

const MAX_FILE_SIZE = 20 * 1024 * 1024;

export async function POST(req: NextRequest) {
  const auth = await requireDatabaseAdmin(req);

  if (!auth.authorized) return auth.response;

  try {
    const formData = await req.formData();

    const file = formData.get('file');
    const confirmation = formData.get('confirmation');

    if (confirmation !== 'RESTORE') {
      return NextResponse.json(
        { success: false, message: 'Restore confirmation is required.' },
        { status: 400 }
      );
    }

    if (!(file instanceof File)) {
      return NextResponse.json(
        { success: false, message: 'Backup file is required.' },
        { status: 400 }
      );
    }

    if (!/\.(txt|json)$/i.test(file.name)) {
      return NextResponse.json(
        { success: false, message: 'Invalid file extension.' },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { success: false, message: 'File size must not exceed 20 MB.' },
        { status: 400 }
      );
    }

    const content = await file.text();

    let parsed: unknown;

    try {
      parsed = JSON.parse(content);
    } catch {
      return NextResponse.json({ success: false, message: 'Invalid JSON file.' }, { status: 400 });
    }

    const validation = validateBackup(parsed);

    if (!validation.valid) {
      return NextResponse.json({ success: false, message: validation.message }, { status: 400 });
    }

    console.log(`Database restore started by admin: ${auth.user.id}`);

    const result = await restoreDatabase(validation.data);

    console.log(`Database restore completed: ${result.totalRecords} records`);

    return NextResponse.json({
      success: true,
      message: 'Database restored successfully.',
      totalRecords: result.totalRecords,
      counts: result.counts,
    });
  } catch (error) {
    console.error('Database restore failed:', error);

    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : 'Database restore failed. Transaction was rolled back if it had not committed.',
      },
      { status: 500 }
    );
  }
}
