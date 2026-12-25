import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/server/auth";

const { GET, POST } = toNextJsHandler({
  handler: async (request: Request) => (await getAuth()).handler(request),
});

export { GET, POST };
