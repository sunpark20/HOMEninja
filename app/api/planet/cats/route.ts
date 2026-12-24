import { handlers } from "@/lib/planet/http";
import { getPlanet } from "@/lib/planet/server";

export const dynamic = "force-dynamic";

export const GET = () => handlers.list(getPlanet);
