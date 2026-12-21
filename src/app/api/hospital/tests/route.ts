import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireHospitalAccess } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// GET: High-speed dedicated endpoint for diagnostic tests
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    let hospitalId = searchParams.get('hospitalId');

    // If no hospitalId provided, find Chuadanga Medical Center or first hospital
    if (!hospitalId) {
      const defaultHospital = await db.hospital.findFirst({
        where: {
          OR: [
            { slug: { contains: 'chuadanga-medical-center' } },
            { name: { contains: 'Chuadanga Medical Center' } },
          ],
        },
        select: { id: true },
      });
      hospitalId = defaultHospital?.id || (await db.hospital.findFirst({ select: { id: true } }))?.id || null;
    }

    if (!hospitalId) {
      return NextResponse.json({ success: false, error: 'Hospital not found.' }, { status: 404 });
    }

    // Single indexed query fetching only necessary test fields
    const hospital = await db.hospital.findUnique({
      where: { id: hospitalId },
      select: {
        id: true,
        name: true,
        address: true,
        slug: true,
        testAvailabilities: {
          select: {
            id: true,
            testId: true,
            hospitalId: true,
            price: true,
            availabilityStatus: true,
            lastVerifiedAt: true,
            test: {
              select: {
                id: true,
                name: true,
                category: true,
                aliases: true,
              },
            },
          },
          orderBy: { test: { name: 'asc' } },
        },
      },
    });

    if (!hospital) {
      return NextResponse.json({ success: false, error: 'Hospital not found.' }, { status: 404 });
    }

    let tests = hospital.testAvailabilities;

    // Fallback if 0 tests configured
    if (tests.length === 0) {
      const allActive = await db.diagnosticTest.findMany({
        where: { isActive: true },
        select: { id: true, name: true, category: true, aliases: true },
        orderBy: { name: 'asc' },
      });
      tests = allActive.map((t) => ({
        id: `virtual-${t.id}`,
        testId: t.id,
        hospitalId: hospital.id,
        price: 500,
        availabilityStatus: 'AVAILABLE',
        lastVerifiedAt: null,
        test: t,
      })) as any;
    }

    return NextResponse.json({
      success: true,
      hospital: {
        id: hospital.id,
        name: hospital.name,
        address: hospital.address,
        slug: hospital.slug,
      },
      tests,
    });
  } catch (error: any) {
    console.error('Error fetching diagnostic tests:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Server error while fetching tests.' },
      { status: 500 }
    );
  }
}

// POST: Add a new custom test for a hospital
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { hospitalId, name, price, category } = body;

    if (!hospitalId || !name || !name.trim()) {
      return NextResponse.json(
        { success: false, error: 'Hospital ID and test name are required.' },
        { status: 400 }
      );
    }

    await requireHospitalAccess(hospitalId);

    const testName = name.trim();
    const baseSlug = testName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    // 1. Find existing DiagnosticTest or create a new one
    let diagnosticTest = await db.diagnosticTest.findFirst({
      where: {
        OR: [
          { name: { equals: testName, mode: 'insensitive' } },
          { slug: baseSlug },
        ],
      },
    });

    if (!diagnosticTest) {
      diagnosticTest = await db.diagnosticTest.create({
        data: {
          name: testName,
          slug: `${baseSlug || 'test'}-${Date.now().toString(36)}`,
          aliases: JSON.stringify([testName]),
          category: category ? category.trim() : 'General Pathology',
          isActive: true,
        },
      });
    }

    // 2. Upsert TestAvailability for this hospital
    const parsedPrice = price !== undefined && price !== null && price !== '' 
      ? Math.max(0, parseInt(price.toString(), 10)) 
      : 500;

    const availability = await db.testAvailability.upsert({
      where: {
        testId_hospitalId: {
          testId: diagnosticTest.id,
          hospitalId,
        },
      },
      update: {
        price: parsedPrice,
        availabilityStatus: 'AVAILABLE',
        lastVerifiedAt: new Date(),
      },
      create: {
        testId: diagnosticTest.id,
        hospitalId,
        price: parsedPrice,
        availabilityStatus: 'AVAILABLE',
      },
      include: {
        test: true,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'New diagnostic test added successfully.',
      availability,
    });
  } catch (error: any) {
    if (error?.message === 'UNAUTHORIZED') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    if (error?.message === 'FORBIDDEN') {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }
    console.error('Error adding diagnostic test:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Server error while adding test.' },
      { status: 500 }
    );
  }
}

// DELETE: Remove a test from hospital's list
export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const testId = searchParams.get('testId');
    const hospitalId = searchParams.get('hospitalId');

    if (!testId || !hospitalId) {
      return NextResponse.json(
        { success: false, error: 'testId and hospitalId are required.' },
        { status: 400 }
      );
    }

    await requireHospitalAccess(hospitalId);

    await db.testAvailability.deleteMany({
      where: {
        testId,
        hospitalId,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Test removed successfully.',
    });
  } catch (error: any) {
    if (error?.message === 'UNAUTHORIZED') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    if (error?.message === 'FORBIDDEN') {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }
    console.error('Error deleting test availability:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Server error while deleting test.' },
      { status: 500 }
    );
  }
}
