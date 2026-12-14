import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthFromRequest } from '@/lib/getAuth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    // 1. Admin authentication
    const user = getAuthFromRequest(req);

    if (!user) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    if (user.role !== 'ADMIN') {
      return NextResponse.json({ message: 'Only admin can export database' }, { status: 403 });
    }

    // 2. Fetch all 23 database models
    const [
      users,
      coachings,
      courses,
      sections,
      lessons,
      coupons,
      enrollments,
      couponUsages,
      progresses,
      notes,
      wishlists,
      reviews,
      quizzes,
      quizQuestions,
      quizOptions,
      quizAttempts,
      quizAnswers,
      assignments,
      assignmentSubmissions,
      payments,
      certificates,
      announcements,
      notifications,
    ] = await Promise.all([
      prisma.user.findMany(),
      prisma.coaching.findMany(),
      prisma.course.findMany(),
      prisma.section.findMany(),
      prisma.lesson.findMany(),
      prisma.coupon.findMany(),
      prisma.enrollment.findMany(),
      prisma.couponUsage.findMany(),
      prisma.progress.findMany(),
      prisma.note.findMany(),
      prisma.wishlist.findMany(),
      prisma.review.findMany(),
      prisma.quiz.findMany(),
      prisma.quizQuestion.findMany(),
      prisma.quizOption.findMany(),
      prisma.quizAttempt.findMany(),
      prisma.quizAnswer.findMany(),
      prisma.assignment.findMany(),
      prisma.assignmentSubmission.findMany(),
      prisma.payment.findMany(),
      prisma.certificate.findMany(),
      prisma.announcement.findMany(),
      prisma.notification.findMany(),
    ]);

    // 3. Create India date and time
    const now = new Date();

    const dateTime = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    }).format(now);

    const timestamp = new Intl.DateTimeFormat('sv-SE', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(now);

    const time = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    })
      .format(now)
      .replace(/:/g, '-');

    // 4. Prepare all database tables
    const tables = {
      users,
      coachings,
      courses,
      sections,
      lessons,
      coupons,
      enrollments,
      couponUsages,
      progresses,
      notes,
      wishlists,
      reviews,
      quizzes,
      quizQuestions,
      quizOptions,
      quizAttempts,
      quizAnswers,
      assignments,
      assignmentSubmissions,
      payments,
      certificates,
      announcements,
      notifications,
    };

    // 5. Calculate total records
    const totalRecords = Object.values(tables).reduce((total, rows) => total + rows.length, 0);

    // 6. Prepare backup object
    const backup = {
      application: 'UpSkills',
      database: 'UpSkills',
      backupType: 'FULL_DATABASE',
      backupVersion: 2,
      exportedAt: now.toISOString(),
      exportedAtIndia: dateTime,
      timezone: 'Asia/Kolkata',
      totalTables: Object.keys(tables).length,
      totalRecords,
      tables,
    };

    // 7. Convert data into JSON
    const json = JSON.stringify(
      backup,
      (_key, value) => (typeof value === 'bigint' ? value.toString() : value),
      2
    );

    // 8. Generate backup filename
    const fileName = `upskills-full-database-backup-${timestamp}_${time}.json`;

    // 9. Download JSON backup
    return new NextResponse(json, {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="${fileName}"`,
        'Cache-Control': 'no-store, no-cache, must-revalidate',
        Pragma: 'no-cache',
      },
    });
  } catch (error) {
    console.error('Full database export failed:', error);

    return NextResponse.json(
      {
        success: false,
        message: 'Database backup failed. Please try again.',
      },
      { status: 500 }
    );
  }
}
