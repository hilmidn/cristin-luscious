import { apiErrorResponse, requireApiUser } from "@/lib/api-auth";
import { getUpcomingClosures } from "@/lib/closures";

export const dynamic = "force-dynamic";

/**
 * GET /api/v1/closures — rentang tanggal toko tutup (libur) yang masih
 * relevan untuk date-picker app mobile (endDate >= hari ini WIB).
 */
export async function GET(request: Request) {
  try {
    await requireApiUser(request);

    const closures = await getUpcomingClosures();

    return Response.json({ ok: true, closures });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
