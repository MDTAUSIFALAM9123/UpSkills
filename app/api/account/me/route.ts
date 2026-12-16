import { NextRequest, NextResponse } from 'next/server';
import { jwtDecode } from 'jwt-decode';
import { prisma } from '@/lib/prisma';

interface TokenPayload {
  id: string;
  name: string;
  email: string;
  phoneNumber?: string;
  role: string;
  exp?: number;
}

export async function GET(req: NextRequest) {
  const token = req.cookies.get('token')?.value;

  if (!token) {
    return NextResponse.json(
      { loggedIn: false },
      { status: 401 }
    );
  }

  try {
    const payload = jwtDecode<TokenPayload>(token);

    // Check token expiration
    if (payload.exp && payload.exp * 1000 < Date.now()) {
      const response = NextResponse.json(
        {
          loggedIn: false,
          message: 'Session expired. Please login again.',
        },
        { status: 401 }
      );

      response.cookies.delete('token');
      return response;
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.id },
      select: {
        id: true,
        name: true,
        phone: true,
        role: true,
        isApproved: true,
      },
    });

    if (!user) {
      const response = NextResponse.json(
        { loggedIn: false },
        { status: 401 }
      );

      response.cookies.delete('token');
      return response;
    }

    // Check approval only for USER role
    if (user.role === 'USER' && !user.isApproved) {
      const response = NextResponse.json(
        {
          loggedIn: false,
          success: false,
          error: true,
          message:
            'Your account has been temporarily deactivated due to pending payment. Please contact the administration to reactivate your account.',
        },
        { status: 403 }
      );

      response.cookies.delete('token');
      return response;
    }

    return NextResponse.json({
      loggedIn: true,
      id: user.id,
      name: user.name,
      phone: user.phone,
      role: user.role,
    });

  } catch (err) {
    console.error('Invalid token:', err);

    const response = NextResponse.json(
      { loggedIn: false },
      { status: 401 }
    );

    response.cookies.delete('token');
    return response;
  }
}
