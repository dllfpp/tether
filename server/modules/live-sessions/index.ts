// Live Claude Code sessions: which conversations a daemon job or a terminal
// owns, and how to deliver a turn into a job without splitting it.
export { hiddenPathPrefixes, isHiddenProjectPath, liveSessionsService } from './services/live-sessions.service.js';
export { resolveLiveRoute } from './services/live-routing.service.js';
export { switchJobModelIfNeeded } from './services/model-switch.service.js';
export { bypassAvailable, deliverToJob, setJobPermissionMode, startJobFromAgentView } from './services/live-inject.service.js';
export {
  refreshAllClaudeSessionNames,
  renameClaudeSession,
  resolveClaudeSessionName,
  syncJobNamesToDb,
} from './services/claude-session-names.service.js';
export { archiveDeletedJobSessions, removeClaudeJobForSession } from './services/job-lifecycle.service.js';
export { prefetchSuggestions } from './services/prompt-suggestion.service.js';
export { isLiveForkInstall } from './services/fork-install.service.js';
export { startJobNotifications } from './services/job-notifications.service.js';
// startSessionIcons: used by server startup to put a topic icon at the start of conversation names.
export { startSessionIcons } from './services/session-icons.service.js';
// isSessionUnread: used by the session lists and upserts to mark a reply not yet read.
export { isSessionUnread, markSessionSeen } from './services/session-seen.service.js';
export { default as liveSessionsRoutes } from './live-sessions.routes.js';
// jobPermissionHookRoutes: used by server startup for the PermissionRequest hook of daemon jobs.
export { default as jobPermissionHookRoutes } from './job-permission-hook.routes.js';
export { loginRateLimit } from './login-rate-limit.middleware.js';
// Job permission prompts (PermissionRequest hook): asked in the chat, answered from there.
export {
  answerJobPermission,
  ensureJobPermissionToken,
  pendingJobPermissions,
  setChatPermissionMode,
  requestJobPermission,
  setJobPermissionBroadcast,
} from './services/job-permissions.service.js';
