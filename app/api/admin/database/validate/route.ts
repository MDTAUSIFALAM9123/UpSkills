import { NextRequest, NextResponse } from 'next/server';
import { requireDatabaseAdmin } from '@/lib/database/admin-guard';
import { validateBackup } from '@/lib/database/restore';

export const runtime = 'nodejs';

const MAX_FILE_SIZE = 20 * 1024 * 1024;

export async function POST(req: NextRequest) {
  const auth = await requireDatabaseAdmin(req);

  if (!auth.authorized) return auth.response;

  try {
    const formData = await req.formData();
    const file = formData.get('file');

    if (!(file instanceof File)) {
      return NextResponse.json(
        { success: false, message: 'Please upload a backup file.' },
        { status: 400 }
      );
    }

    if (!/\.(txt|json)$/i.test(file.name)) {
      return NextResponse.json(
        { success: false, message: 'Only TXT and JSON files are allowed.' },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { success: false, message: 'File must be between 1 byte and 20 MB.' },
        { status: 400 }
      );
    }

    const text = await file.text();

    let parsed: unknown;

    try {
      parsed = JSON.parse(text);
    } catch {
      return NextResponse.json(
        { success: false, message: 'Invalid JSON format inside the file.' },
        { status: 400 }
      );
    }

    const result = validateBackup(parsed);

    if (!result.valid) {
      return NextResponse.json({ success: false, message: result.message }, { status: 400 });
    }

    const counts = Object.fromEntries(
      Object.entries(result.data.tables).map(([key, records]) => [key, records.length])
    );

    return NextResponse.json({
      success: true,
      message: 'Backup validation successful.',
      preview: {
        application: result.data.application,
        backupVersion: result.data.backupVersion,
        exportedAt: result.data.exportedAt,
        exportedAtIndia: result.data.exportedAtIndia,
        totalTables: result.data.totalTables,
        totalRecords: result.data.totalRecords,
        counts,
      },
    });
  } catch (error) {
    console.error('Backup validation error:', error);

    return NextResponse.json(
      { success: false, message: 'Unable to validate backup file.' },
      { status: 500 }
    );
  }
}
