 import { connectDB } from "@/lib/db";
import { Watchlist } from "@/models/watchlist";

export async function POST(req: Request) {
  await connectDB();

  const body = await req.json();

  await Watchlist.create(body);

  return Response.json({ success: true });
}

export async function GET(req: Request) {
  await connectDB();

  const { searchParams } = new URL(req.url);
  const userId = searchParams.get("userId");

  const list = await Watchlist.find({ userId });

  return Response.json({ success: true, list });
}