import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthFromRequest } from '@/lib/getAuth';

export async function requireDatabaseAdmin(req: NextRequest) {
  try {
    const auth = getAuthFromRequest(req);

    if (!auth?.id) {
      return {
        authorized: false as const,
        response: NextResponse.json({ success: false, message: 'Unauthorized.' }, { status: 401 }),
      };
    }

    const user = await prisma.user.findUnique({
      where: { id: auth.id },
      select: {
        id: true,
        role: true,
        isApproved: true,
      },
    });

    if (!user || user.role !== 'ADMIN' || !user.isApproved) {
      return {
        authorized: false as const,
        response: NextResponse.json(
          { success: false, message: 'Admin access required.' },
          { status: 403 }
        ),
      };
    }

    return {
      authorized: true as const,
      user,
    };
  } catch {
    return {
      authorized: false as const,
      response: NextResponse.json(
        { success: false, message: 'Authentication failed.' },
        { status: 401 }
      ),
    };
  }
}
