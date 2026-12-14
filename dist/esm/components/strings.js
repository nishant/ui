// src/components/strings.ts
var OVERLAY_STRINGS = {
  close: "Close",
  cancel: "Cancel",
  menu: "Menu",
  back: "Back: ",
  contextMenu: "Actions",
  opensInNewTab: "opens in a new tab"
};
var SHELL_STRINGS = {
  sections: "Sections",
  onThisPage: "On this page",
  more: "More",
  hubTitle: "Back to nish.software",
  hubLabel: "\u2190 nish.software",
  moreActions: "More actions",
  skipToContent: "Skip to content",
  sidebar: "Sidebar",
  expandSidebar: "Expand sidebar",
  collapseSidebar: "Collapse sidebar",
  newCount: (value) => `${value} new`
};
var STATUS_STRINGS = {
  loading: "Loading",
  failedToLoad: "Failed to load",
  retry: "Retry",
  nothingHere: "Nothing here yet",
  loadingNamed: (label) => `Loading ${label}`,
  offline: "You're offline",
  serverUnreachable: "Can't reach the server",
  actions: "Actions"
};
var THEME_STRINGS = {
  theme: "Theme",
  themeSystem: "System",
  themeLight: "Light",
  themeDark: "Dark",
  themeToggleLabel: (current, next) => `Theme: ${current}. Switch to ${next}`,
  themePreset: "Theme preset",
  themePresetPlaceholder: "Preset\u2026"
};
var ERROR_STRINGS = {
  errorStaleTitle: "A new version is available",
  errorStaleBody: "Reload the page to get the latest version.",
  errorTitle: "Something went wrong",
  errorBody: "An unexpected error occurred.",
  errorDetails: "Details",
  errorTryAgain: "Try again",
  errorReload: "Reload page"
};
var DISPLAY_STRINGS = {
  dismiss: "Dismiss",
  moreCount: (count) => `${count} more`,
  copy: "Copy",
  copied: "Copied",
  copyFailed: "Copy failed",
  legend: "Legend",
  noData: "No data",
  noDataNamed: (label) => `${label}: no data`,
  rangeLabel: (low, high, current, min, max) => `Range ${low} to ${high}${current != null ? `, current ${current}` : ""}, within ${min} to ${max}`,
  chartTruncated: (shown, total) => `First ${shown} of ${total} points`,
  chartTotal: "Total"
};
var CALENDAR_VIEW_STRINGS = {
  calendarAllDay: "All day",
  calendarToday: "Today",
  calendarTomorrow: "Tomorrow",
  calendarNothing: "Nothing",
  calendarMore: (n) => `+${n} more`,
  calendarDayOf: (i, n) => `Day ${i} of ${n}`,
  calendarNow: (time) => `Now, ${time}`,
  calendarDayItems: (date, n) => n === 0 ? date : n === 1 ? `${date}, 1 item` : `${date}, ${n} items`,
  calendarTentative: "Tentative",
  calendarDeclined: "Declined",
  calendarShowLess: "Show less",
  heatPrevious: "Previous cell",
  heatNext: "Next cell"
};
var FIELD_STRINGS = {
  optional: "Optional",
  search: "Search",
  clearSearch: "Clear search",
  remove: "Remove",
  removeNamed: (name) => `Remove ${name}`,
  clear: "Clear",
  noMatches: "No matches",
  resultsCount: (n) => `${n} ${n === 1 ? "result" : "results"}`,
  searching: "Searching\u2026",
  removeTag: (tag) => `Remove ${tag}`,
  maxTags: (max) => `You can add up to ${max}`
};
var FILTER_STRINGS = {
  filters: "Filters",
  clearFilters: "Clear filters",
  done: "Done",
  activeCount: (n) => `${n} active`
};
var PICKER_STRINGS = {
  invalidDate: "Enter a valid date.",
  chooseDate: "Choose date",
  changeDate: (date) => `Change date, ${date}`,
  previousMonth: "Previous month",
  nextMonth: "Next month",
  month: "Month",
  year: "Year",
  dayToken: "DD",
  monthToken: "MM",
  yearToken: "YYYY",
  chooseDates: "Choose dates",
  changeDates: (range) => `Change dates, ${range}`,
  dateRange: (from, to) => `${from} to ${to}`,
  rangeStarted: (start) => `Start date ${start}. Pick the end date.`,
  invalidDateRange: "Enter a valid date range."
};
var MULTI_SELECT_STRINGS = {
  optionAdded: (l) => `Added ${l}`,
  optionRemoved: (l) => `Removed ${l}`,
  clearAll: "Clear all",
  maxSelected: (n) => `You can pick up to ${n}`
};
var CAROUSEL_STRINGS = {
  carouselRole: "carousel",
  slideRole: "slide",
  slideLabel: (n, c) => `${n} of ${c}`,
  previousSlide: "Previous slide",
  nextSlide: "Next slide",
  goToSlide: (n) => `Go to slide ${n}`,
  slidePicker: "Choose slide",
  startRotation: "Start slide rotation",
  stopRotation: "Stop slide rotation"
};
var COMMAND_STRINGS = {
  searchPlaceholder: "Search\u2026",
  noResults: "No results",
  results: "Results"
};
var TABLE_STRINGS = {
  sortAnnounce: (header, dir) => dir ? `Sorted by ${header}, ${dir === "asc" ? "ascending" : "descending"}` : "Sorting cleared",
  sortBy: "Sort by",
  sortToggle: (dir) => dir === "desc" ? "Sorted descending, switch to ascending" : "Sorted ascending, switch to descending",
  sortDefault: "Default"
};
var SETTINGS_STRINGS = {
  saving: "Saving\u2026",
  saved: "Saved",
  saveFailed: "Could not save",
  enterNumber: "Enter a number"
};
var SPLIT_STRINGS = {
  resizeColumns: "Resize columns",
  resizeRows: "Resize rows",
  layoutPresets: "Layout presets"
};
var MEDIA_STRINGS = {
  live: "Live",
  offlineBadge: "Offline"
};
var PLAYER_STRINGS = {
  player: "Player",
  playerPlay: "Play",
  playerPause: "Pause",
  playerPrevious: "Previous",
  playerNext: "Next",
  playerShuffle: "Shuffle",
  playerRepeat: (mode) => mode === "one" ? "Repeat: this one" : mode === "all" ? "Repeat: all" : "Repeat: off",
  playerPosition: "Position",
  playerPositionOf: (position, duration) => `${position} of ${duration}`
};
var PROGRESS_STRINGS = {
  progress: "Progress",
  progressIndeterminate: "Loading"
};
var FLOW_STRINGS = {
  agentQueued: "Queued",
  agentRunning: "Running",
  agentDone: "Done",
  agentFailed: "Failed",
  stepDone: ", done",
  stepFailed: ", failed",
  workflow: "Workflow",
  activity: "Activity",
  other: "Other",
  waiting: "Waiting",
  noActivity: "No activity yet"
};
var CANVAS_STRINGS = {
  systemMap: "System map",
  zoomOut: "Zoom out",
  zoomIn: "Zoom in",
  fitToScreen: "Fit to screen",
  followActivity: "Follow activity",
  canvasLines: "Lines",
  canvasRole: "canvas"
};
var TOKEN_STRINGS = {
  serviceTokens: "Service tokens",
  serviceTokensIntro: "Machine clients, like the nish MCP server, use these tokens to read this app. Revoking one stops it at once.",
  loadingServiceTokens: "Loading service tokens",
  tokenRevoke: "Revoke",
  tokenRevoked: "Revoked",
  tokenRevokedAt: (when) => `Revoked ${when}`,
  tokenRevokeNamed: (name) => `Revoke ${name}`,
  tokenRevokeTitle: (name) => `Revoke ${name}?`,
  tokenRevokeFailed: "Could not revoke the token.",
  tokenEmpty: "No service tokens. No machine client can read this app.",
  tokenRevokeBody: 'Anything using this token gets "Unauthorized" from now on. This cannot be undone: to restore access, issue a new token with npm run tokens in nishant/mcp.',
  tokenCreated: (when) => `created ${when}`,
  tokenFromEnv: "from SERVICE_TOKENS"
};
var INBOX_STRINGS = {
  inboxMarkHandled: "Mark handled",
  inboxSnooze: "Snooze",
  inboxActions: "Actions",
  inboxViews: "Inbox views",
  inboxOpen: "Open",
  inboxSnoozed: "Snoozed",
  inboxHandled: "Handled",
  inboxFilterBySource: "Filter by source",
  inboxHappened: (count) => `Happened ${count} times`
};
var PAGING_STRINGS = {
  previousPage: "Previous page",
  nextPage: "Next page",
  pageLabel: (n) => `Page ${n}`,
  pageOfCount: (page, count) => `Page ${page} of ${count}`,
  paginationLabel: "Pagination",
  breadcrumbs: "Breadcrumbs"
};
var FILE_STRINGS = {
  dropzoneLabel: "Drop files here or browse",
  browseFiles: "Browse files",
  removeFile: (name) => `Remove ${name}`
};
var AVATAR_STRINGS = {
  avatar: "Avatar",
  avatarMore: (count) => `${count} more`
};
var SLIDER_STRINGS = {
  sliderMin: "Minimum",
  sliderMax: "Maximum"
};
var ACCORDION_STRINGS = {
  accordion: "Accordion"
};
var TIME_STRINGS = {
  hour: "Hour",
  minute: "Minute",
  dayPeriod: "AM/PM",
  invalidTime: "Enter a valid time."
};
var DASH_STRINGS = {
  tileOpen: "Open",
  kpiTrend: (label) => `${label} trend`,
  deltaUp: "up",
  deltaDown: "down",
  deltaFlat: "no change",
  dashEditLayout: "Edit layout",
  dashDone: "Done",
  dashAddWidget: "Add widget",
  dashAddTitle: "Add a widget",
  dashAddSubtitle: "Hidden widgets and widgets that are not available yet",
  dashEditHint: "Drag tiles to reorder them, or use the arrows. Sizes follow the screen.",
  dashMoveEarlier: (title) => `Move ${title} earlier`,
  dashMoveLater: (title) => `Move ${title} later`,
  dashHide: (title) => `Hide ${title}`,
  dashShow: "Add",
  dashHidden: "Hidden",
  dashMoved: (title, position, total) => `${title} moved to position ${position} of ${total}`,
  dashAllShown: "Every widget is on the dashboard.",
  dashSize: (title, size) => `Change size of ${title}, now ${size}`,
  dashSizeChanged: (title, size) => `${title} is now ${size}`,
  dashSizeName: (span) => ({ s: "Small", m: "Medium", l: "Large", xl: "Extra large", full: "Full width" })[span] ?? span,
  dashSettings: (title) => `Settings for ${title}`
};
var APPEARANCE_STRINGS = {
  appearanceAccent: "Accent color",
  appearanceAccentHint: "Buttons, links, selection and the first chart series.",
  appearanceFont: "Font",
  appearanceFontSample: "Aa 0123 $1,950.00",
  appearanceTextSize: "Text size",
  appearanceDensity: "Density",
  appearanceDensityHint: "Compact fits more on each screen.",
  appearanceMonoNumbers: "Monospace numbers",
  appearanceMonoNumbersHint: "Numbers line up in tables and headline figures."
};
var APPROVAL_STRINGS = {
  approvalTitle: "Approve this action?",
  approvalApprove: "Approve",
  approvalDeny: "Deny",
  approvalClose: "Close",
  approvalExpiresIn: (time) => `Expires in ${time}`,
  approvalExpired: "This request expired. Start it again.",
  passkeyTitle: "Confirm with your passkey",
  passkeyAction: "Confirm",
  passkeyWaiting: "Waiting for your passkey.",
  passkeyFailed: "The passkey check did not finish. Try again.",
  passkeyUnsupported: "This browser cannot use passkeys.",
  passkeyLocked: "Too many tries. Wait a few minutes and try again."
};
var FILE_KIND_LABELS = {
  markdown: "Markdown",
  code: "Code",
  text: "Text",
  image: "Image",
  pdf: "PDF",
  data: "Data",
  other: "File"
};
var CHAT_STRINGS = {
  chatAssistant: "Assistant",
  chatTurnActions: "Message actions",
  chatThinking: "Thinking",
  chatThinkingLive: "Thinking\u2026",
  chatThoughtFor: (seconds) => `Thought for ${seconds}s`,
  chatUsedTools: (count) => count === 1 ? "Used 1 tool" : `Used ${count} tools`,
  chatUsingTools: (count) => count === 1 ? "Using 1 tool" : `Using ${count} tools`,
  chatSeconds: (seconds) => `${seconds}s`,
  chatMilliseconds: (ms) => `${ms} ms`,
  chatToolRunning: "Running",
  chatToolOk: "Succeeded",
  chatToolError: "Failed",
  chatToolWaiting: "Waiting",
  chatApprovalWaiting: "Waiting for your approval",
  chatApprovalApproved: "Approved",
  chatApprovalDenied: "Denied",
  chatApprovalExpired: "Expired",
  chatApprovalExpiresIn: (minutes) => `Expires in ${minutes} min`,
  chatReview: "Review",
  chatDeny: "Deny",
  chatMessage: "Message",
  chatSend: "Send",
  chatStop: "Stop",
  chatSuggestions: "Suggestions",
  chatRemoveAttachment: (title) => `Remove ${title}`,
  chatQuestionOther: "Other",
  chatQuestionOtherPlaceholder: "Type your answer",
  chatQuestionSubmit: "Submit",
  chatQuestionSkip: "Skip",
  chatQuestionSkipped: "Skipped",
  markdownImage: (alt) => `Image: ${alt}`,
  markdownCode: "Code",
  chatFileKind: (kind) => FILE_KIND_LABELS[kind] ?? FILE_KIND_LABELS.other,
  chatFileOpen: (name) => `Open ${name}`,
  fileViewerMode: "View",
  fileViewerRendered: "Rendered",
  fileViewerSource: "Source",
  fileViewerDownload: "Download",
  fileViewerLoading: "Loading the file",
  fileViewerNoPreview: "This file has no preview here. Download it to open it.",
  fileViewerTruncated: (shown) => `Showing the first ${shown} characters.`,
  fileViewerEmpty: "This file is empty.",
  chatPickerTitle: "Options",
  chatVoiceDictate: "Dictate",
  chatVoiceHint: "Hold to talk, or tap to start and stop",
  chatVoiceListening: "Listening\u2026",
  chatTaskRunning: "Running",
  chatTaskQueued: "Queued",
  chatTaskWaiting: "Waiting",
  chatTaskDone: "Done",
  chatTaskFailed: "Failed",
  chatTaskProgress: (title) => `${title} progress`
};
var AUTH_ERRORS = {
  state: "That sign-in took too long or was opened in another tab. Try again.",
  denied: "Sign-in was canceled.",
  unverified: "That Google account has no verified email address.",
  google: "Google did not answer. Try again in a minute.",
  config: "Sign-in is not set up for this app yet.",
  disabled: "This account has been turned off.",
  mismatch: "That email belongs to a different Google account here. Ask Nish.",
  rate: "Too many tries. Wait a minute and try again.",
  sso: "",
  refused: "This account cannot sign in here."
};
var AUTH_STRINGS = {
  signInTitle: (app) => `Sign in to ${app}`,
  signInBody: "Use the Google account Nish added. Anyone else can sign in and ask for access.",
  signInWithGoogle: "Sign in with Google",
  usePassword: "Use the password instead",
  password: "Password",
  signIn: "Sign in",
  signingIn: "Signing in",
  noAccessTitle: "No access yet",
  noAccessBody: (email, app) => `You are signed in as ${email}, but this account cannot open ${app} yet.`,
  disabledBody: "This account has been turned off. Ask Nish if that is a mistake.",
  requestAccess: "Ask Nish for access",
  requestSent: "Request sent. You will get access once Nish approves it.",
  switchAccount: "Use another account",
  signOut: "Sign out",
  rolesLabel: (roles) => `Roles: ${roles}`,
  accountMenu: "Account",
  authError: (code) => AUTH_ERRORS[code] ?? ""
};
var DEFAULT_STRINGS = /* @__PURE__ */ Object.assign(
  {},
  OVERLAY_STRINGS,
  SHELL_STRINGS,
  STATUS_STRINGS,
  THEME_STRINGS,
  ERROR_STRINGS,
  DISPLAY_STRINGS,
  CALENDAR_VIEW_STRINGS,
  FIELD_STRINGS,
  FILTER_STRINGS,
  PICKER_STRINGS,
  MULTI_SELECT_STRINGS,
  CAROUSEL_STRINGS,
  COMMAND_STRINGS,
  TABLE_STRINGS,
  SETTINGS_STRINGS,
  SPLIT_STRINGS,
  MEDIA_STRINGS,
  PLAYER_STRINGS,
  PROGRESS_STRINGS,
  FLOW_STRINGS,
  CANVAS_STRINGS,
  TOKEN_STRINGS,
  INBOX_STRINGS,
  PAGING_STRINGS,
  FILE_STRINGS,
  AVATAR_STRINGS,
  SLIDER_STRINGS,
  ACCORDION_STRINGS,
  TIME_STRINGS,
  AUTH_STRINGS,
  DASH_STRINGS,
  APPEARANCE_STRINGS,
  APPROVAL_STRINGS,
  CHAT_STRINGS
);
export {
  ACCORDION_STRINGS,
  APPEARANCE_STRINGS,
  APPROVAL_STRINGS,
  AUTH_STRINGS,
  AVATAR_STRINGS,
  CALENDAR_VIEW_STRINGS,
  CANVAS_STRINGS,
  CAROUSEL_STRINGS,
  CHAT_STRINGS,
  COMMAND_STRINGS,
  DASH_STRINGS,
  DEFAULT_STRINGS,
  DISPLAY_STRINGS,
  ERROR_STRINGS,
  FIELD_STRINGS,
  FILE_STRINGS,
  FILTER_STRINGS,
  FLOW_STRINGS,
  INBOX_STRINGS,
  MEDIA_STRINGS,
  MULTI_SELECT_STRINGS,
  OVERLAY_STRINGS,
  PAGING_STRINGS,
  PICKER_STRINGS,
  PLAYER_STRINGS,
  PROGRESS_STRINGS,
  SETTINGS_STRINGS,
  SHELL_STRINGS,
  SLIDER_STRINGS,
  SPLIT_STRINGS,
  STATUS_STRINGS,
  TABLE_STRINGS,
  THEME_STRINGS,
  TIME_STRINGS,
  TOKEN_STRINGS
};
