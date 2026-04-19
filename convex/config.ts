import { query } from "./_generated/server";

// Returns the Agora App ID from server environment for use in the frontend
export const getAgoraAppId = query({
  args: {},
  handler: async (): Promise<string | null> => {
    return process.env.AGORA_APP_ID ?? null;
  },
});
