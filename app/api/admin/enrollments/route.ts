import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthFromRequest } from '@/lib/getAuth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    // Verify admin authentication
    const auth = await getAuthFromRequest(req);

    if (!auth?.id) {
      return NextResponse.json({ message: 'Unauthorized. Please login again.' }, { status: 401 });
    }

    // Verify admin role from database
    const admin = await prisma.user.findUnique({
      where: { id: auth.id },
      select: { role: true },
    });

    if (!admin || admin.role !== 'ADMIN') {
      return NextResponse.json({ message: 'Access denied. Admin only.' }, { status: 403 });
    }

    // Fetch all enrollments
    const enrollments = await prisma.enrollment.findMany({
      select: {
        id: true,
        isActive: true,
        createdAt: true,

        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },

        course: {
          select: {
            id: true,
            title: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json(enrollments, { status: 200 });
  } catch (error) {
    console.error('Admin enrollments GET error:', error);

    return NextResponse.json({ message: 'Failed to fetch enrollments.' }, { status: 500 });
  }
}
