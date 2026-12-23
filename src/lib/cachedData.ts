import { unstable_cache } from 'next/cache';
import { db } from '@/lib/db';

const fetchCachedHomeData = unstable_cache(
  async () => {
    const [hospitals, doctors, dCount, bCount, heroSlides] = await Promise.all([
        db.hospital.findMany({
          where: {
            status: { in: ['ACTIVE', 'APPROVED'] },
          },
          select: {
            id: true,
            name: true,
            slug: true,
            hospitalType: true,
            address: true,
            phone: true,
            emergencyPhone: true,
            updatedAt: true,
            isFeatured: true,
            status: true,
            districtId: true,
            facilities: { select: { id: true, facilityName: true } },
            _count: { select: { doctors: true } },
          },
          orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
        }),
        db.doctor.findMany({
          where: {
            status: 'ACTIVE',
          },
          select: {
            id: true,
            name: true,
            slug: true,
            degrees: true,
            specialization: true,
            bmdcNumber: true,
            experienceYears: true,
            consultationFee: true,
            chamberRoom: true,
            phone: true,
            createdAt: true,
            isTelemedicineAvailable: true,
            telemedicineFee: true,
            status: true,
            hospitalId: true,
            departmentId: true,
            hospital: {
              select: {
                id: true,
                name: true,
                slug: true,
                address: true,
                phone: true,
              },
            },
            department: {
              select: {
                id: true,
                nameBn: true,
                nameEn: true,
              },
            },
            schedules: {
              select: {
                id: true,
                dayOfWeek: true,
                startTime: true,
                endTime: true,
                chamberName: true,
                chamberAddress: true,
                roomNumber: true,
                district: true,
                consultationFee: true,
                isTelemedicine: true,
              },
            },
          },
          orderBy: { experienceYears: 'desc' },
        }),
        db.doctor.count(),
        db.bloodDonor.count({ where: { status: 'approved' } }),
        (db as any).heroSlide
          .findMany({
            where: { isActive: true },
            orderBy: [{ orderIndex: 'asc' }, { createdAt: 'asc' }],
          })
          .catch(() => []),
      ]);

      const registeredHospitals = (hospitals || []).map((h: any) => {
        const v = h.updatedAt ? new Date(h.updatedAt).getTime() : 1;
        return {
          ...h,
          logoUrl: `/api/media/image?type=hospital-logo&id=${encodeURIComponent(h.id)}&v=${v}`,
          coverUrl: `/api/media/image?type=hospital-cover&id=${encodeURIComponent(h.id)}&v=${v}`,
        };
      });

      const registeredDoctors = (doctors || []).map((d: any) => {
        const v = d.createdAt ? new Date(d.createdAt).getTime() : 1;
        return {
          ...d,
          photoUrl: `/api/media/image?type=doctor-photo&id=${encodeURIComponent(d.id)}&v=${v}`,
        };
      });

      return {
        registeredHospitals,
        registeredDoctors,
        doctorCount: dCount,
        bloodDonorCount: bCount,
        heroSlides: heroSlides || [],
      };
  },
  ['home-page-data-v2'],
  { revalidate: 60, tags: ['home', 'doctors', 'hospitals'] }
);

export async function getCachedHomeData() {
  try {
    return await fetchCachedHomeData();
  } catch (err) {
    console.error('Error fetching cached homepage data:', err);
    return {
      registeredHospitals: [],
      registeredDoctors: [],
      doctorCount: 0,
      bloodDonorCount: 0,
      heroSlides: [],
    };
  }
}

const fetchCachedDoctorsList = unstable_cache(
  async () => {
    const dbDoctors = await db.doctor.findMany({
        where: {
          status: 'ACTIVE',
        },
        select: {
          id: true,
          name: true,
          slug: true,
          degrees: true,
          specialization: true,
          bmdcNumber: true,
          experienceYears: true,
          consultationFee: true,
          chamberRoom: true,
          phone: true,
          createdAt: true,
          isTelemedicineAvailable: true,
          telemedicineFee: true,
          status: true,
          hospitalId: true,
          departmentId: true,
          hospital: {
            select: {
              id: true,
              name: true,
              slug: true,
              address: true,
              phone: true,
              district: {
                select: {
                  id: true,
                  nameBn: true,
                  nameEn: true,
                  slug: true,
                  division: {
                    select: {
                      id: true,
                      nameBn: true,
                      nameEn: true,
                    },
                  },
                },
              },
            },
          },
          department: {
            select: {
              id: true,
              nameBn: true,
              nameEn: true,
            },
          },
          schedules: {
            select: {
              id: true,
              dayOfWeek: true,
              startTime: true,
              endTime: true,
              chamberName: true,
              chamberAddress: true,
              roomNumber: true,
              district: true,
              consultationFee: true,
              isTelemedicine: true,
            },
          },
        },
        orderBy: { experienceYears: 'desc' },
      });

      return (dbDoctors || []).map((d: any) => {
        const v = d.createdAt ? new Date(d.createdAt).getTime() : 1;
        return {
          ...d,
          photoUrl: `/api/media/image?type=doctor-photo&id=${encodeURIComponent(d.id)}&v=${v}`,
        };
      });
  },
  ['doctors-directory-list-v2'],
  { revalidate: 60, tags: ['doctors'] }
);

export async function getCachedDoctorsList() {
  try {
    return await fetchCachedDoctorsList();
  } catch (err) {
    console.error('Error fetching cached doctors:', err);
    return [];
  }
}

const fetchCachedHospitalsList = unstable_cache(
  async () => {
    const dbHospitals = await db.hospital.findMany({
        where: {
          status: { in: ['ACTIVE', 'APPROVED'] },
        },
        select: {
          id: true,
          name: true,
          slug: true,
          hospitalType: true,
          address: true,
          phone: true,
          emergencyPhone: true,
          updatedAt: true,
          isFeatured: true,
          status: true,
          districtId: true,
          district: {
            select: {
              id: true,
              nameBn: true,
              nameEn: true,
              slug: true,
              division: {
                select: {
                  id: true,
                  nameBn: true,
                  nameEn: true,
                },
              },
            },
          },
          facilities: { select: { id: true, facilityName: true } },
          _count: { select: { doctors: true, departments: true, reviews: true } },
        },
        orderBy: [{ isFeatured: 'desc' }, { name: 'asc' }],
      });

      return (dbHospitals || []).map((h: any) => {
        const v = h.updatedAt ? new Date(h.updatedAt).getTime() : 1;
        return {
          ...h,
          logoUrl: `/api/media/image?type=hospital-logo&id=${encodeURIComponent(h.id)}&v=${v}`,
          coverUrl: `/api/media/image?type=hospital-cover&id=${encodeURIComponent(h.id)}&v=${v}`,
        };
      });
  },
  ['hospitals-directory-list-v2'],
  { revalidate: 60, tags: ['hospitals'] }
);

export async function getCachedHospitalsList() {
  try {
    return await fetchCachedHospitalsList();
  } catch (err) {
    console.error('Error fetching cached hospitals:', err);
    return [];
  }
}

const fetchCachedDivisionsList = unstable_cache(
  async () => {
    const dbDivisions = await db.division.findMany({
      include: {
        districts: {
          include: {
            _count: { select: { hospitals: true } },
          },
          orderBy: { nameEn: 'asc' },
        },
      },
      orderBy: { nameEn: 'asc' },
    });
    return dbDivisions || [];
  },
  ['districts-divisions-list-v2'],
  { revalidate: 300, tags: ['districts', 'hospitals'] }
);

export async function getCachedDivisionsList() {
  try {
    return await fetchCachedDivisionsList();
  } catch (err) {
    console.error('Error fetching cached divisions:', err);
    return [];
  }
}
