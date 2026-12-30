// Typed RPC client: POSTs {action, args} to /actions on this site's own
// Node server and returns the typed response. Server errors come back as
// {error: "message"} and are thrown so the UI can show the message.

import type { Actions } from "./types";

export type ApiResponse<TApi, K extends keyof Actions> = Actions[K]["response"];
export type ApiRequest<TApi, K extends keyof Actions> = Actions[K]["request"];

type ApiClient = {
  [K in keyof Actions]: (args: Actions[K]["request"]) => Promise<Actions[K]["response"]>;
};

async function call(action: string, args: unknown): Promise<unknown> {
  const res = await fetch("/actions", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action, args }),
  });
  const data = (await res.json().catch(() => null)) as { error?: string } | null;
  if (!res.ok) {
    throw new Error(data?.error || "No response from the server. Please try again.");
  }
  return data;
}

export const api = new Proxy({} as ApiClient, {
  get(_target, prop: string) {
    return (args: unknown) => call(prop, args ?? {});
  },
});
