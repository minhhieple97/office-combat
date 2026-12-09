import { cookies } from "next/headers";
import { guestCookie, guestOwner } from "@/app/api/v1/_lib/guest";

export async function currentGuest() {
  return guestOwner((await cookies()).get(guestCookie)?.value);
}
