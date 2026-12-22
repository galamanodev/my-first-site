// The on/off switch for the chat. Off unless CHAT_ENABLED is exactly "true",
// so a missing variable never turns the chat (and its API bill) on.
// Server-only: the layout reads it while rendering (a static page is rendered
// at build time, so changing the variable on Vercel needs a Redeploy), and
// the API route reads it on every request.
export function isChatEnabled(): boolean {
  return process.env.CHAT_ENABLED === "true";
}
