import { NextResponse } from "next/server";

export async function middleware(request) {
  // Temporary pass-through middleware.
  // Current client auth uses local storage sessions, so server middleware
  // cannot reliably read auth state without Supabase SSR cookie integration.
  // Keeping this neutral prevents login redirect loops.
  return NextResponse.next();
}

export const config = {
  matcher: ["/employer/:path*", "/attendee/:path*"],
};
