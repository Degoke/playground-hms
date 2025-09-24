import type { Route } from "./+types/logout";
import { clearLoginCookie } from "~/lib/auth";

export async function action({}: Route.ActionArgs) {
  return new Response(null, {
    status: 302,
    headers: {
      Location: "/login",
      "Set-Cookie": clearLoginCookie(),
    },
  });
}

export default function Logout() {
  return null;
}


