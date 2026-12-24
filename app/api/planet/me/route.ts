import { handlers } from "@/lib/planet/http";
import { getPlanet } from "@/lib/planet/server";

export const dynamic = "force-dynamic";

export const GET = (request: Request) => handlers.mine(getPlanet, request);
export const PUT = (request: Request) => handlers.dress(getPlanet, request);
export const DELETE = (request: Request) => handlers.leave(getPlanet, request);
