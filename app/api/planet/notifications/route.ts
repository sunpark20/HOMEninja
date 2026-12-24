import { handlers } from "@/lib/planet/http";
import { getPlanet } from "@/lib/planet/server";

export const dynamic = "force-dynamic";

export const POST = (request: Request) => handlers.notified(getPlanet, request);
