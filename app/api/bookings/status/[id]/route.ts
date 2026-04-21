import { connectDB } from "@/lib/db";
import { Booking } from "@/models/booking";

// ✅ GET BOOKING STATUS
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectDB();
    const { id } = await params;
    const booking = await Booking.findById(id);
    if (!booking) return Response.json({ success: false, message: "Booking not found" }, { status: 404 });
    return Response.json({ success: true, data: booking });
  } catch (error: any) {
    return Response.json({ success: false, message: error.message }, { status: 500 });
  }
}

// ✅ UPDATE BOOKING WITH ADDONS
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectDB();
    const { id } = await params;
    const body = await req.json();
    const { snacks, snacksPaid, parking, totalAmount } = body;

    const booking = await Booking.findById(id);
    if (!booking) return Response.json({ success: false, message: "Booking not found" }, { status: 404 });

    // Update fields
    if (snacks) booking.snacks = [...new Set([...(booking.snacks || []), ...snacks])];
    if (snacksPaid !== undefined) booking.snacksPaid = snacksPaid;
    if (parking) booking.parking = { ...booking.parking, ...parking };
    if (totalAmount !== undefined) booking.totalAmount = totalAmount;

    await booking.save();

    return Response.json({ success: true, data: booking });
  } catch (error: any) {
    return Response.json({ success: false, message: error.message }, { status: 500 });
  }
}
