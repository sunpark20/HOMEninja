import { handlers } from "@/lib/planet/http";
import { adminPassword, getPlanet } from "@/lib/planet/server";

export const dynamic = "force-dynamic";

export const GET = (request: Request) => handlers.review(getPlanet, request, adminPassword);
export const POST = (request: Request) => handlers.moderate(getPlanet, request, adminPassword);
