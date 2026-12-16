import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthFromRequest } from '@/lib/getAuth';

export const runtime = 'nodejs';

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await getAuthFromRequest(req);

    if (!auth?.id) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    // Verify admin from database
    const admin = await prisma.user.findUnique({
      where: { id: auth.id },
      select: { role: true },
    });

    if (!admin || admin.role !== 'ADMIN') {
      return NextResponse.json({ message: 'Access denied' }, { status: 403 });
    }

    const { id } = await params;
    const body = await req.json();

    if (typeof body.isActive !== 'boolean') {
      return NextResponse.json({ message: 'Invalid status' }, { status: 400 });
    }

    const enrollment = await prisma.enrollment.findUnique({
      where: { id },
    });

    if (!enrollment) {
      return NextResponse.json({ message: 'Enrollment not found' }, { status: 404 });
    }

    const updated = await prisma.enrollment.update({
      where: { id },
      data: { isActive: body.isActive },
    });

    return NextResponse.json({
      success: true,
      message: body.isActive ? 'Course enrollment activated.' : 'Course enrollment deactivated.',
      enrollment: updated,
    });
  } catch (error) {
    console.error('Enrollment status error:', error);

    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}
