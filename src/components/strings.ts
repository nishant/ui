/* User-facing English strings, one typed object. No directive, no React. Set them once with
 * <NishProvider strings>; a per-instance prop always wins. */

import type { AuthErrorCode } from '../auth-types';

export interface NishStrings {
  /** Modal, Drawer, SheetHandle, CommandPalette: close button label. */
  close: string;
  /** ConfirmDialog, service-tokens revoke dialog: cancel button. */
  cancel: string;
  /** DropdownMenu: sheet title on phones. */
  menu: string;
  /** DropdownMenu sub-menu header, read by screen readers before the parent label. */
  back: string;
  /** ContextMenu: the menu's accessible name when no menuLabel is given. */
  contextMenu: string;
  /** CommandPalette: accessible name of the external-link mark on a row that opens in a new tab. */
  opensInNewTab: string;
  /** VirtualTable: live-region message after the sort changes (dir null when cleared). */
  sortAnnounce: (header: string, dir: 'asc' | 'desc' | null) => string;
  /** Toast, Callout: dismiss button. */
  dismiss: string;
  /** Callout: badge label for a repeat count. */
  moreCount: (count: number) => string;
  /** CopyButton: idle label. */
  copy: string;
  /** CopyButton: label after copying. */
  copied: string;
  /** CopyButton: label when copying failed. */
  copyFailed: string;
  /** AppHeader: hub pill title. */
  hubTitle: string;
  /** AppHeader: hub pill text. */
  hubLabel: string;
  /** AppHeader: overflow kebab. */
  moreActions: string;
  /** BottomNav, MoreSheet, AppShell: the More tab and sheet title. */
  more: string;
  /** ChartLegend, LineChart: legend landmark. */
  legend: string;
  /** Field, FieldGroup: tag for a non-required field. */
  optional: string;
  /** SearchInput, FilterBar, CommandPalette: input placeholder and aria fallback. */
  search: string;
  /** SearchInput: clear button. */
  clearSearch: string;
  /** Chip: remove button without a name. */
  remove: string;
  /** Chip: remove button for a named chip. */
  removeNamed: (name: string) => string;
  /** Combobox, CommandPalette: empty list. */
  noMatches: string;
  /** Combobox, MultiSelect, CommandPalette: polite announcement of how many results are showing. */
  resultsCount: (count: number) => string;
  /** Combobox, FilterBar, FilterSheet: clear button. */
  clear: string;
  /** Combobox: loading row. */
  searching: string;
  /** DatePicker: custom validity message for text that is not a date. */
  invalidDate: string;
  /** DatePicker: calendar button name while empty. */
  chooseDate: string;
  /** DatePicker: calendar button name once a date is set. */
  changeDate: (date: string) => string;
  /** Calendar: previous month button. */
  previousMonth: string;
  /** Calendar: next month button. */
  nextMonth: string;
  /** Calendar: month select name. */
  month: string;
  /** Calendar: year select name. */
  year: string;
  /** DatePicker: day token in the placeholder. */
  dayToken: string;
  /** DatePicker: month token in the placeholder. */
  monthToken: string;
  /** DatePicker: year token in the placeholder. */
  yearToken: string;
  /** DateRangePicker: calendar button name while empty, and the popover name. */
  chooseDates: string;
  /** DateRangePicker: calendar button name once a range is set. */
  changeDates: (range: string) => string;
  /** RangeCalendar, DateRangePicker: two dates read as a range. */
  dateRange: (from: string, to: string) => string;
  /** RangeCalendar: live-region text after the first day is picked. */
  rangeStarted: (start: string) => string;
  /** DateRangePicker: custom validity message for text that is not a range. */
  invalidDateRange: string;
  /** TimeField: name of the hour box. */
  hour: string;
  /** TimeField: name of the minute box. */
  minute: string;
  /** TimeField: name of the AM/PM select. */
  dayPeriod: string;
  /** TimeField: custom validity message for a time that is incomplete or not allowed. */
  invalidTime: string;
  /** MultiSelect: announcement after a value is added. */
  optionAdded: (label: string) => string;
  /** MultiSelect: announcement after a value is removed. */
  optionRemoved: (label: string) => string;
  /** MultiSelect: clear-all button. */
  clearAll: string;
  /** MultiSelect: announcement when the pick limit is reached. */
  maxSelected: (max: number) => string;
  /** Carousel: role description of the region. */
  carouselRole: string;
  /** Carousel: role description of each slide. */
  slideRole: string;
  /** Carousel: label of each slide. */
  slideLabel: (n: number, count: number) => string;
  /** Carousel: previous slide button. */
  previousSlide: string;
  /** Carousel: next slide button. */
  nextSlide: string;
  /** Carousel: slide picker dot name. */
  goToSlide: (n: number) => string;
  /** Carousel: label of the slide picker group. */
  slidePicker: string;
  /** Carousel: start auto-rotation button. */
  startRotation: string;
  /** Carousel: stop auto-rotation button. */
  stopRotation: string;
  /** CommandPalette: input placeholder. */
  searchPlaceholder: string;
  /** CommandPalette: nothing found. */
  noResults: string;
  /** CommandPalette: listbox label. */
  results: string;
  /** Spinner, Skeleton, SkeletonRows, SkeletonCard, LoadingBar, Progress: announced loading state. */
  loading: string;
  /** ErrorState, AsyncPanel: default message. */
  failedToLoad: string;
  /** ErrorState, ConnectionBanner: retry button. */
  retry: string;
  /** StickyActionBar: landmark label. */
  actions: string;
  /** ConnectionBanner: offline message. */
  offline: string;
  /** ConnectionBanner: default message when the server probe fails. */
  serverUnreachable: string;
  /** ResponsiveTable, AsyncPanel: empty state. */
  nothingHere: string;
  /** ResponsiveTable: skeleton label. */
  loadingNamed: (label: string) => string;
  /** ResponsiveTable: phone sort select label. */
  sortBy: string;
  /** ResponsiveTable: phone sort default option. */
  sortDefault: string;
  /** LineChart, BarChart: empty text. */
  noData: string;
  /** LineChart, BarChart: aria label of an empty chart. */
  noDataNamed: (label: string) => string;
  /** RangeBar: default accessible name, with locale-formatted numbers (current is null when not set). */
  rangeLabel: (low: string, high: string, current: string | null, min: string, max: string) => string;
  /** LineChart: last row of the hidden data table when it was cut short. */
  chartTruncated: (shown: number, total: number) => string;
  /** StackedBarChart: the total column of the hidden table and the total in the readout. */
  chartTotal: string;
  /** WeekCalendar, AgendaList: an all-day item's time, and the all-day row's name. */
  calendarAllDay: string;
  /** AgendaList, MonthCalendar: the day header for today, and the Today button. */
  calendarToday: string;
  /** AgendaList: the day header for tomorrow. */
  calendarTomorrow: string;
  /** AgendaList: a day with nothing on it, and the default empty text. */
  calendarNothing: string;
  /** WeekCalendar, MonthCalendar: the button for items that do not fit. */
  calendarMore: (n: number) => string;
  /** WeekCalendar, AgendaList: which day of a multi-day item this is. */
  calendarDayOf: (i: number, n: number) => string;
  /** AgendaList, WeekCalendar: the current-time marker's name. */
  calendarNow: (time: string) => string;
  /** MonthCalendar: a day's name with its item count. */
  calendarDayItems: (date: string, n: number) => string;
  /** WeekCalendar, AgendaList, MonthCalendar: screen-reader note on a tentative item. */
  calendarTentative: string;
  /** WeekCalendar, AgendaList, MonthCalendar: screen-reader note on a declined item. */
  calendarDeclined: string;
  /** WeekCalendar: folds the opened all-day row or "+n more" list. */
  calendarShowLess: string;
  /** HeatGrid: the touch button that selects the previous cell. */
  heatPrevious: string;
  /** HeatGrid: the touch button that selects the next cell. */
  heatNext: string;
  /** FilterBar, FilterSheet: title. */
  filters: string;
  /** FilterBar: clear all filters. */
  clearFilters: string;
  /** FilterSheet: result button. */
  done: string;
  /** FilterBar: badge aria label. */
  activeCount: (n: number) => string;
  /** Nav badges: aria label. */
  newCount: (value: string | number) => string;
  /** BottomNav, NavRail, SectionNav: landmark. */
  sections: string;
  /** SectionNav: default landmark name. */
  onThisPage: string;
  /** MoreSheet: theme row. */
  theme: string;
  /** NavRail: sidebar landmark. */
  sidebar: string;
  /** NavRail: expand button. */
  expandSidebar: string;
  /** NavRail: collapse button. */
  collapseSidebar: string;
  /** AppShell: skip link. */
  skipToContent: string;
  /** ThemeToggle: name of the system mode. */
  themeSystem: string;
  /** ThemeToggle: name of the light mode. */
  themeLight: string;
  /** ThemeToggle: name of the dark mode. */
  themeDark: string;
  /** ThemeToggle: button label for the current and next mode. */
  themeToggleLabel: (current: string, next: string) => string;
  /** ThemeToggle: preset select aria label. */
  themePreset: string;
  /** ThemeToggle: preset select placeholder. */
  themePresetPlaceholder: string;
  /** AppErrorBoundary: title when a new version is deployed. */
  errorStaleTitle: string;
  /** AppErrorBoundary: body when a new version is deployed. */
  errorStaleBody: string;
  /** AppErrorBoundary: title. */
  errorTitle: string;
  /** AppErrorBoundary: body when the error has no message. */
  errorBody: string;
  /** AppErrorBoundary: stack summary. */
  errorDetails: string;
  /** AppErrorBoundary: reset button. */
  errorTryAgain: string;
  /** AppErrorBoundary: reload button. */
  errorReload: string;
  /** useSaveStatus, SettingRow: saving. */
  saving: string;
  /** useSaveStatus, SettingRow: saved. */
  saved: string;
  /** useSaveStatus, SettingRow: failed with no message. */
  saveFailed: string;
  /** NumberField: validation message. */
  enterNumber: string;
  /** SplitDividers: column divider label. */
  resizeColumns: string;
  /** SplitDividers: row divider label. */
  resizeRows: string;
  /** LayoutPresetPicker: group label. */
  layoutPresets: string;
  /** MediaRow: live badge. */
  live: string;
  /** MediaRow: offline badge. */
  offlineBadge: string;
  /** NowPlaying: the name of the player group. */
  player: string;
  /** NowPlaying: the play button. */
  playerPlay: string;
  /** NowPlaying: the pause button. */
  playerPause: string;
  /** NowPlaying: the previous button. */
  playerPrevious: string;
  /** NowPlaying: the next button. */
  playerNext: string;
  /** NowPlaying: the shuffle button. */
  playerShuffle: string;
  /** NowPlaying: the repeat button, naming its current mode. */
  playerRepeat: (mode: 'off' | 'all' | 'one') => string;
  /** NowPlaying: the name of the position slider or bar. */
  playerPosition: string;
  /** NowPlaying: the spoken position ("1:05 of 3:20"). */
  playerPositionOf: (position: string, duration: string) => string;
  /** FlowSteps: group label. */
  progress: string;
  /** AgentNode: spoken state word. */
  agentQueued: string;
  /** AgentNode: spoken state word. */
  agentRunning: string;
  /** AgentNode: spoken state word. */
  agentDone: string;
  /** AgentNode: spoken state word. */
  agentFailed: string;
  /** FlowSteps: hidden text appended to a finished step. */
  stepDone: string;
  /** FlowSteps: hidden text appended to a failed step. */
  stepFailed: string;
  /** ResponsiveTable: label of the sort-direction button, from the current direction. */
  sortToggle: (dir: 'asc' | 'desc' | null) => string;
  /** WorkflowBoard: group label. */
  workflow: string;
  /** ActivityFeed: group label. */
  activity: string;
  /** WorkflowBoard: catch-all column. */
  other: string;
  /** WorkflowBoard: waiting column. */
  waiting: string;
  /** ActivityFeed: empty text. */
  noActivity: string;
  /** SystemCanvas: region label. */
  systemMap: string;
  /** SystemCanvas: zoom out button. */
  zoomOut: string;
  /** SystemCanvas: zoom in button. */
  zoomIn: string;
  /** SystemCanvas: fit button. */
  fitToScreen: string;
  /** SystemCanvas: follow button. */
  followActivity: string;
  /** SystemCanvas legend: menu label. */
  canvasLines: string;
  /** SystemCanvas: role description of the canvas region. */
  canvasRole: string;
  /** ServiceTokens: title. */
  serviceTokens: string;
  /** ServiceTokens: intro text. */
  serviceTokensIntro: string;
  /** ServiceTokens: loading label. */
  loadingServiceTokens: string;
  /** ServiceTokens: revoke button and confirm label. */
  tokenRevoke: string;
  /** ServiceTokens: revoked tag. */
  tokenRevoked: string;
  /** ServiceTokens: revoked tag title with a time. */
  tokenRevokedAt: (when: string) => string;
  /** ServiceTokens: revoke button aria label. */
  tokenRevokeNamed: (name: string) => string;
  /** ServiceTokens: confirm dialog title. */
  tokenRevokeTitle: (name: string) => string;
  /** ServiceTokens: revoke failure with no message. */
  tokenRevokeFailed: string;
  /** ServiceTokens: empty-list message. */
  tokenEmpty: string;
  /** ServiceTokens: body of the revoke confirm dialog. */
  tokenRevokeBody: string;
  /** ServiceTokens: created-at text on a row. */
  tokenCreated: (when: string) => string;
  /** ServiceTokens: source tag for a token that comes from the SERVICE_TOKENS environment variable. */
  tokenFromEnv: string;
  /** Inbox: mark-handled action. */
  inboxMarkHandled: string;
  /** Inbox: snooze action. */
  inboxSnooze: string;
  /** Inbox: row actions menu. */
  inboxActions: string;
  /** Inbox: tab list label. */
  inboxViews: string;
  /** Inbox: Open tab. */
  inboxOpen: string;
  /** Inbox: Snoozed tab. */
  inboxSnoozed: string;
  /** Inbox: Handled tab. */
  inboxHandled: string;
  /** Inbox: source chip group label. */
  inboxFilterBySource: string;
  /** Inbox: repeat count aria label. */
  inboxHappened: (count: number) => string;
  /** Pagination: previous button. */
  previousPage: string;
  /** Pagination: next button. */
  nextPage: string;
  /** Pagination: page button aria label. */
  pageLabel: (n: number) => string;
  /** Pagination: compact text, for example "Page 3 of 10". */
  pageOfCount: (page: number, count: number) => string;
  /** Pagination: nav landmark. */
  paginationLabel: string;
  /** Breadcrumbs: nav landmark. */
  breadcrumbs: string;
  /** TagInput: remove button aria label. */
  removeTag: (tag: string) => string;
  /** TagInput: shown when a tag is refused because the limit is reached. */
  maxTags: (max: number) => string;
  /** FileDropzone: drop area text. */
  dropzoneLabel: string;
  /** FileDropzone: browse button. */
  browseFiles: string;
  /** FileDropzone: remove button aria label. */
  removeFile: (name: string) => string;
  /** Avatar: fallback image label. */
  avatar: string;
  /** AvatarGroup: overflow badge aria label. */
  avatarMore: (count: number) => string;
  /** Slider: minimum thumb label on a range. */
  sliderMin: string;
  /** Slider: maximum thumb label on a range. */
  sliderMax: string;
  /** Accordion: group label. */
  accordion: string;
  /** Progress: label of an indeterminate bar. */
  progressIndeterminate: string;
  /** SignInCard: title. */
  signInTitle: (app: string) => string;
  /** SignInCard: text under the title. */
  signInBody: string;
  /** SignInCard: the Google button. */
  signInWithGoogle: string;
  /** SignInCard: reveals the password form. */
  usePassword: string;
  /** SignInCard: password field label. */
  password: string;
  /** SignInCard: password form submit button. */
  signIn: string;
  /** SignInCard: submit button label while the password is checked. */
  signingIn: string;
  /** NoAccessCard: title. */
  noAccessTitle: string;
  /** NoAccessCard: text for a signed-in account that does not hold the app's access grant. */
  noAccessBody: (email: string, app: string) => string;
  /** NoAccessCard: text for an account that has been turned off. */
  disabledBody: string;
  /** NoAccessCard: button that asks the owner for access. */
  requestAccess: string;
  /** NoAccessCard: shown instead of the request button once the request went out. */
  requestSent: string;
  /** NoAccessCard, UserMenu: link back to the Google account chooser. */
  switchAccount: string;
  /** NoAccessCard, UserMenu: ends the session. */
  signOut: string;
  /** UserMenu: the line that lists the account's roles. */
  rolesLabel: (roles: string) => string;
  /** UserMenu: accessible name of the avatar button. */
  accountMenu: string;
  /** SignInCard: the message for a failed sign-in (`?auth_error=`). Empty for `sso`, which shows nothing. */
  authError: (code: AuthErrorCode) => string;
  /** Tile: the header link or button that opens the full view. */
  tileOpen: string;
  /** KpiStrip: accessible name of a figure's sparkline. */
  kpiTrend: (label: string) => string;
  /** Delta: spoken direction of a rise. */
  deltaUp: string;
  /** Delta: spoken direction of a fall. */
  deltaDown: string;
  /** Delta: spoken text for a zero change. */
  deltaFlat: string;
  /** DashEditControls: the button that starts edit mode. */
  dashEditLayout: string;
  /** DashEditControls: the button that ends edit mode. */
  dashDone: string;
  /** DashEditControls: the button that opens the add-widget drawer. */
  dashAddWidget: string;
  /** DashEditGrid: title of the add-widget drawer. */
  dashAddTitle: string;
  /** DashEditGrid: subtitle of the add-widget drawer. */
  dashAddSubtitle: string;
  /** DashEditGrid: hint shown above the grid in edit mode. */
  dashEditHint: string;
  /** DashEditGrid: the move-earlier arrow on a tile. */
  dashMoveEarlier: (title: string) => string;
  /** DashEditGrid: the move-later arrow on a tile. */
  dashMoveLater: (title: string) => string;
  /** DashEditGrid: the hide button on a tile. */
  dashHide: (title: string) => string;
  /** DashEditGrid: the button that puts a hidden widget back. */
  dashShow: string;
  /** DashEditGrid: tag on a hidden widget in the add-widget drawer. */
  dashHidden: string;
  /** DashEditGrid: live-region message after a tile moves. */
  dashMoved: (title: string, position: number, total: number) => string;
  /** DashEditGrid: add-widget drawer text when nothing is hidden or waiting. */
  dashAllShown: string;
  /** DashEditGrid: the size button on a tile; `size` is a name from dashSizeName. */
  dashSize: (title: string, size: string) => string;
  /** DashEditGrid: live-region message after a tile changes size. */
  dashSizeChanged: (title: string, size: string) => string;
  /** DashEditGrid: the name of a tile size (s, m, l, xl, full). */
  dashSizeName: (span: 's' | 'm' | 'l' | 'xl' | 'full') => string;
  /** DashEditGrid: the settings button on a tile. */
  dashSettings: (title: string) => string;
  /** AppearanceFields: accent picker label. */
  appearanceAccent: string;
  /** AppearanceFields: accent picker hint. */
  appearanceAccentHint: string;
  /** AppearanceFields: font picker label. */
  appearanceFont: string;
  /** AppearanceFields: sample text shown in each font. */
  appearanceFontSample: string;
  /** AppearanceFields: text size picker label. */
  appearanceTextSize: string;
  /** AppearanceFields: density picker label. */
  appearanceDensity: string;
  /** AppearanceFields: density picker hint. */
  appearanceDensityHint: string;
  /** AppearanceFields: monospace numbers switch label. */
  appearanceMonoNumbers: string;
  /** AppearanceFields: monospace numbers switch hint. */
  appearanceMonoNumbersHint: string;
  /** ApprovalSheet: the default heading. */
  approvalTitle: string;
  /** ApprovalSheet: the default label of the Approve button. */
  approvalApprove: string;
  /** ApprovalSheet: the default label of the Deny button. */
  approvalDeny: string;
  /** ApprovalSheet: the label the Deny button takes once the request has expired. */
  approvalClose: string;
  /** ApprovalSheet: the countdown under the title; `time` is `m:ss`. */
  approvalExpiresIn: (time: string) => string;
  /** ApprovalSheet: the notice shown once the request has expired. */
  approvalExpired: string;
  /** PasskeyPrompt: the default title. */
  passkeyTitle: string;
  /** PasskeyPrompt: the default label of the button. */
  passkeyAction: string;
  /** PasskeyPrompt: the line shown while the browser waits for the passkey. */
  passkeyWaiting: string;
  /** PasskeyPrompt: the line shown after a cancelled or failed check. */
  passkeyFailed: string;
  /** PasskeyPrompt: the line shown when the browser has no passkey support. */
  passkeyUnsupported: string;
  /** PasskeyPrompt: the line shown after too many failed tries. */
  passkeyLocked: string;
  /** AssistantTurn: the default name over an assistant reply. */
  chatAssistant: string;
  /** TurnActions: the accessible name of the row of message actions. */
  chatTurnActions: string;
  /** ChatThinking: the summary when no duration is known. */
  chatThinking: string;
  /** ChatThinking: the summary while the model is still thinking. */
  chatThinkingLive: string;
  /** ChatThinking: the summary once thinking took `seconds` seconds. */
  chatThoughtFor: (seconds: number) => string;
  /** ToolCallGroup: the summary once every call has finished. */
  chatUsedTools: (count: number) => string;
  /** ToolCallGroup: the summary while any call is still running. */
  chatUsingTools: (count: number) => string;
  /** ToolCallGroup: a duration in seconds, `seconds` already formatted (`1.2`). */
  chatSeconds: (seconds: string) => string;
  /** ToolCallGroup: one call's duration in milliseconds. */
  chatMilliseconds: (ms: number) => string;
  /** ToolCallGroup: the screen reader label of a running call. */
  chatToolRunning: string;
  /** ToolCallGroup: the screen reader label of a call that worked. */
  chatToolOk: string;
  /** ToolCallGroup: the screen reader label of a call that failed. */
  chatToolError: string;
  /** ToolCallGroup: the screen reader label of a call that waits (for an approval). */
  chatToolWaiting: string;
  /** ChatApprovalCard: the default title while the request waits. */
  chatApprovalWaiting: string;
  /** ChatApprovalCard: the title once approved. */
  chatApprovalApproved: string;
  /** ChatApprovalCard: the title once denied. */
  chatApprovalDenied: string;
  /** ChatApprovalCard: the title once expired. */
  chatApprovalExpired: string;
  /** ChatApprovalCard: the time left, in whole minutes rounded up. */
  chatApprovalExpiresIn: (minutes: number) => string;
  /** ChatApprovalCard: the default label of the Review button. */
  chatReview: string;
  /** ChatApprovalCard: the default label of the Deny button. */
  chatDeny: string;
  /** ChatComposer: the default accessible name of the text box. */
  chatMessage: string;
  /** ChatComposer: the Send button. */
  chatSend: string;
  /** ChatComposer: the Stop button shown while a reply is running. */
  chatStop: string;
  /** ChatComposer: the accessible name of the suggestion chips. */
  chatSuggestions: string;
  /** ChatAttachment: the remove button's name. */
  chatRemoveAttachment: (title: string) => string;
  /** ChatQuestionCard: the Other row's label. */
  chatQuestionOther: string;
  /** ChatQuestionCard: the Other text field's placeholder. */
  chatQuestionOtherPlaceholder: string;
  /** ChatQuestionCard: the Submit button. */
  chatQuestionSubmit: string;
  /** ChatQuestionCard: the Skip button. */
  chatQuestionSkip: string;
  /** ChatQuestionCard: an answered card whose question was skipped. */
  chatQuestionSkipped: string;
  /** Markdown: the link text of an image, which is never loaded. */
  markdownImage: (alt: string) => string;
  /** Markdown: the label of a code block with no language. */
  markdownCode: string;
  /** ChatFileTile: the label of a file kind (`markdown`, `code`, `text`, `image`, `pdf`, `data`, `other`) when the
   *  name has no short extension. */
  chatFileKind: (kind: string) => string;
  /** ChatFileTile: the open button's name. */
  chatFileOpen: (name: string) => string;
  /** FileViewer: the name of the Rendered / Source toggle. */
  fileViewerMode: string;
  /** FileViewer: the toggle option that shows Markdown rendered. */
  fileViewerRendered: string;
  /** FileViewer: the toggle option that shows the source text. */
  fileViewerSource: string;
  /** FileViewer and FileViewerSheet: the Download link. */
  fileViewerDownload: string;
  /** FileViewer: announced while the file loads. */
  fileViewerLoading: string;
  /** FileViewer: a file that cannot be shown here (a PDF or another binary). */
  fileViewerNoPreview: string;
  /** FileViewer: the note under text cut at `shown` characters. */
  fileViewerTruncated: (shown: string) => string;
  /** FileViewer: an empty file. */
  fileViewerEmpty: string;
  /** ChatPickerMenu: the title of the menu (the sheet's title on a phone). */
  chatPickerTitle: string;
  /** ChatVoiceButton: the mic button's name. */
  chatVoiceDictate: string;
  /** ChatVoiceButton: the tooltip on how to use it. */
  chatVoiceHint: string;
  /** ChatVoiceButton: announced while it listens. */
  chatVoiceListening: string;
  /** TaskRow: the state pill of a running task. */
  chatTaskRunning: string;
  /** TaskRow: the state pill of a queued task. */
  chatTaskQueued: string;
  /** TaskRow: the state pill of a task waiting for someone. */
  chatTaskWaiting: string;
  /** TaskRow: the state pill of a finished task. */
  chatTaskDone: string;
  /** TaskRow: the state pill of a failed task. */
  chatTaskFailed: string;
  /** TaskRow: the progress bar's name. */
  chatTaskProgress: (title: string) => string;
}

/* Groups are module-level constants: `useStrings` memoizes on their identity, so never build one inside a
 * component. Every key of NishStrings is in exactly one group (checked below and in strings.test.ts). */

/** @internal Defaults for Modal, Drawer, SheetHandle, ConfirmDialog, CommandPalette, DropdownMenu, ContextMenu. */
export const OVERLAY_STRINGS = {
  close: 'Close',
  cancel: 'Cancel',
  menu: 'Menu',
  back: 'Back: ',
  contextMenu: 'Actions',
  opensInNewTab: 'opens in a new tab',
} satisfies Partial<NishStrings>;

/** @internal Defaults for AppShell, AppHeader, BottomNav, NavRail, NavSidebar, SectionNav, MoreSheet, nav-items, Breadcrumbs, Inbox and the Callout/display badges. */
export const SHELL_STRINGS = {
  sections: 'Sections',
  onThisPage: 'On this page',
  more: 'More',
  hubTitle: 'Back to nish.software',
  hubLabel: '← nish.software',
  moreActions: 'More actions',
  skipToContent: 'Skip to content',
  sidebar: 'Sidebar',
  expandSidebar: 'Expand sidebar',
  collapseSidebar: 'Collapse sidebar',
  newCount: (value) => `${value} new`,
} satisfies Partial<NishStrings>;

/** @internal Defaults for Spinner, Skeleton, ErrorState, AsyncPanel, ConnectionBanner, StickyActionBar, ResponsiveTable, VirtualTable, Inbox, AppShell and ServiceTokens (retry). */
export const STATUS_STRINGS = {
  loading: 'Loading',
  failedToLoad: 'Failed to load',
  retry: 'Retry',
  nothingHere: 'Nothing here yet',
  loadingNamed: (label) => `Loading ${label}`,
  offline: "You're offline",
  serverUnreachable: "Can't reach the server",
  actions: 'Actions',
} satisfies Partial<NishStrings>;

/** @internal Defaults for ThemeToggle, MoreSheet and the React-free theme entry. */
export const THEME_STRINGS = {
  theme: 'Theme',
  themeSystem: 'System',
  themeLight: 'Light',
  themeDark: 'Dark',
  themeToggleLabel: (current, next) => `Theme: ${current}. Switch to ${next}`,
  themePreset: 'Theme preset',
  themePresetPlaceholder: 'Preset…',
} satisfies Partial<NishStrings>;

/** @internal Defaults for AppErrorBoundary. */
export const ERROR_STRINGS = {
  errorStaleTitle: 'A new version is available',
  errorStaleBody: 'Reload the page to get the latest version.',
  errorTitle: 'Something went wrong',
  errorBody: 'An unexpected error occurred.',
  errorDetails: 'Details',
  errorTryAgain: 'Try again',
  errorReload: 'Reload page',
} satisfies Partial<NishStrings>;

/** @internal Defaults for Toast, Callout, CopyButton, ChartLegend, LineChart, BarChart, StackedBarChart. */
export const DISPLAY_STRINGS = {
  dismiss: 'Dismiss',
  moreCount: (count) => `${count} more`,
  copy: 'Copy',
  copied: 'Copied',
  copyFailed: 'Copy failed',
  legend: 'Legend',
  noData: 'No data',
  noDataNamed: (label) => `${label}: no data`,
  rangeLabel: (low, high, current, min, max) =>
    `Range ${low} to ${high}${current != null ? `, current ${current}` : ''}, within ${min} to ${max}`,
  chartTruncated: (shown, total) => `First ${shown} of ${total} points`,
  chartTotal: 'Total',
} satisfies Partial<NishStrings>;

/** @internal Defaults for WeekCalendar, AgendaList, MonthCalendar, HeatGrid. */
export const CALENDAR_VIEW_STRINGS = {
  calendarAllDay: 'All day',
  calendarToday: 'Today',
  calendarTomorrow: 'Tomorrow',
  calendarNothing: 'Nothing',
  calendarMore: (n) => `+${n} more`,
  calendarDayOf: (i, n) => `Day ${i} of ${n}`,
  calendarNow: (time) => `Now, ${time}`,
  calendarDayItems: (date, n) => (n === 0 ? date : n === 1 ? `${date}, 1 item` : `${date}, ${n} items`),
  calendarTentative: 'Tentative',
  calendarDeclined: 'Declined',
  calendarShowLess: 'Show less',
  heatPrevious: 'Previous cell',
  heatNext: 'Next cell',
} satisfies Partial<NishStrings>;

/** @internal Defaults for Field, SearchInput, Chip, Combobox, MultiSelect, TagInput, FilterBar, CommandPalette. */
export const FIELD_STRINGS = {
  optional: 'Optional',
  search: 'Search',
  clearSearch: 'Clear search',
  remove: 'Remove',
  removeNamed: (name) => `Remove ${name}`,
  clear: 'Clear',
  noMatches: 'No matches',
  resultsCount: (n) => `${n} ${n === 1 ? 'result' : 'results'}`,
  searching: 'Searching…',
  removeTag: (tag) => `Remove ${tag}`,
  maxTags: (max) => `You can add up to ${max}`,
} satisfies Partial<NishStrings>;

/** @internal Defaults for FilterBar, FilterSheet. */
export const FILTER_STRINGS = {
  filters: 'Filters',
  clearFilters: 'Clear filters',
  done: 'Done',
  activeCount: (n) => `${n} active`,
} satisfies Partial<NishStrings>;

/** @internal Defaults for Calendar, RangeCalendar, DatePicker, DateRangePicker. */
export const PICKER_STRINGS = {
  invalidDate: 'Enter a valid date.',
  chooseDate: 'Choose date',
  changeDate: (date) => `Change date, ${date}`,
  previousMonth: 'Previous month',
  nextMonth: 'Next month',
  month: 'Month',
  year: 'Year',
  dayToken: 'DD',
  monthToken: 'MM',
  yearToken: 'YYYY',
  chooseDates: 'Choose dates',
  changeDates: (range) => `Change dates, ${range}`,
  dateRange: (from, to) => `${from} to ${to}`,
  rangeStarted: (start) => `Start date ${start}. Pick the end date.`,
  invalidDateRange: 'Enter a valid date range.',
} satisfies Partial<NishStrings>;

/** @internal Defaults for MultiSelect. */
export const MULTI_SELECT_STRINGS = {
  optionAdded: (l) => `Added ${l}`,
  optionRemoved: (l) => `Removed ${l}`,
  clearAll: 'Clear all',
  maxSelected: (n) => `You can pick up to ${n}`,
} satisfies Partial<NishStrings>;

/** @internal Defaults for Carousel. */
export const CAROUSEL_STRINGS = {
  carouselRole: 'carousel',
  slideRole: 'slide',
  slideLabel: (n, c) => `${n} of ${c}`,
  previousSlide: 'Previous slide',
  nextSlide: 'Next slide',
  goToSlide: (n) => `Go to slide ${n}`,
  slidePicker: 'Choose slide',
  startRotation: 'Start slide rotation',
  stopRotation: 'Stop slide rotation',
} satisfies Partial<NishStrings>;

/** @internal Defaults for CommandPalette. */
export const COMMAND_STRINGS = {
  searchPlaceholder: 'Search…',
  noResults: 'No results',
  results: 'Results',
} satisfies Partial<NishStrings>;

/** @internal Defaults for VirtualTable, ResponsiveTable. */
export const TABLE_STRINGS = {
  sortAnnounce: (header, dir) => (dir ? `Sorted by ${header}, ${dir === 'asc' ? 'ascending' : 'descending'}` : 'Sorting cleared'),
  sortBy: 'Sort by',
  sortToggle: (dir) => (dir === 'desc' ? 'Sorted descending, switch to ascending' : 'Sorted ascending, switch to descending'),
  sortDefault: 'Default',
} satisfies Partial<NishStrings>;

/** @internal Defaults for useSaveStatus, SettingRow, NumberField. */
export const SETTINGS_STRINGS = {
  saving: 'Saving…',
  saved: 'Saved',
  saveFailed: 'Could not save',
  enterNumber: 'Enter a number',
} satisfies Partial<NishStrings>;

/** @internal Defaults for SplitDividers, LayoutPresetPicker. */
export const SPLIT_STRINGS = {
  resizeColumns: 'Resize columns',
  resizeRows: 'Resize rows',
  layoutPresets: 'Layout presets',
} satisfies Partial<NishStrings>;

/** @internal Defaults for MediaRow, SystemCanvas nodes. */
export const MEDIA_STRINGS = {
  live: 'Live',
  offlineBadge: 'Offline',
} satisfies Partial<NishStrings>;

/** @internal Defaults for NowPlaying. */
export const PLAYER_STRINGS = {
  player: 'Player',
  playerPlay: 'Play',
  playerPause: 'Pause',
  playerPrevious: 'Previous',
  playerNext: 'Next',
  playerShuffle: 'Shuffle',
  playerRepeat: (mode) => (mode === 'one' ? 'Repeat: this one' : mode === 'all' ? 'Repeat: all' : 'Repeat: off'),
  playerPosition: 'Position',
  playerPositionOf: (position, duration) => `${position} of ${duration}`,
} satisfies Partial<NishStrings>;

/** @internal Defaults for Progress, FlowSteps. */
export const PROGRESS_STRINGS = {
  progress: 'Progress',
  progressIndeterminate: 'Loading',
} satisfies Partial<NishStrings>;

/** @internal Defaults for WorkflowBoard, ActivityFeed. */
export const FLOW_STRINGS = {
  agentQueued: 'Queued',
  agentRunning: 'Running',
  agentDone: 'Done',
  agentFailed: 'Failed',
  stepDone: ', done',
  stepFailed: ', failed',
  workflow: 'Workflow',
  activity: 'Activity',
  other: 'Other',
  waiting: 'Waiting',
  noActivity: 'No activity yet',
} satisfies Partial<NishStrings>;

/** @internal Defaults for SystemCanvas and its legend, and MapView's buttons. */
export const CANVAS_STRINGS = {
  systemMap: 'System map',
  zoomOut: 'Zoom out',
  zoomIn: 'Zoom in',
  fitToScreen: 'Fit to screen',
  followActivity: 'Follow activity',
  canvasLines: 'Lines',
  canvasRole: 'canvas',
} satisfies Partial<NishStrings>;

/** @internal Defaults for ServiceTokens. */
export const TOKEN_STRINGS = {
  serviceTokens: 'Service tokens',
  serviceTokensIntro:
    'Machine clients, like the nish MCP server, use these tokens to read this app. Revoking one stops it at once.',
  loadingServiceTokens: 'Loading service tokens',
  tokenRevoke: 'Revoke',
  tokenRevoked: 'Revoked',
  tokenRevokedAt: (when) => `Revoked ${when}`,
  tokenRevokeNamed: (name) => `Revoke ${name}`,
  tokenRevokeTitle: (name) => `Revoke ${name}?`,
  tokenRevokeFailed: 'Could not revoke the token.',
  tokenEmpty: 'No service tokens. No machine client can read this app.',
  tokenRevokeBody:
    'Anything using this token gets "Unauthorized" from now on. This cannot be undone: to restore access, issue a new token with npm run tokens in nishant/mcp.',
  tokenCreated: (when) => `created ${when}`,
  tokenFromEnv: 'from SERVICE_TOKENS',
} satisfies Partial<NishStrings>;

/** @internal Defaults for Inbox. */
export const INBOX_STRINGS = {
  inboxMarkHandled: 'Mark handled',
  inboxSnooze: 'Snooze',
  inboxActions: 'Actions',
  inboxViews: 'Inbox views',
  inboxOpen: 'Open',
  inboxSnoozed: 'Snoozed',
  inboxHandled: 'Handled',
  inboxFilterBySource: 'Filter by source',
  inboxHappened: (count) => `Happened ${count} times`,
} satisfies Partial<NishStrings>;

/** @internal Defaults for Pagination, Breadcrumbs. */
export const PAGING_STRINGS = {
  previousPage: 'Previous page',
  nextPage: 'Next page',
  pageLabel: (n) => `Page ${n}`,
  pageOfCount: (page, count) => `Page ${page} of ${count}`,
  paginationLabel: 'Pagination',
  breadcrumbs: 'Breadcrumbs',
} satisfies Partial<NishStrings>;

/** @internal Defaults for FileDropzone. */
export const FILE_STRINGS = {
  dropzoneLabel: 'Drop files here or browse',
  browseFiles: 'Browse files',
  removeFile: (name) => `Remove ${name}`,
} satisfies Partial<NishStrings>;

/** @internal Defaults for Avatar, AvatarGroup. */
export const AVATAR_STRINGS = {
  avatar: 'Avatar',
  avatarMore: (count) => `${count} more`,
} satisfies Partial<NishStrings>;

/** @internal Defaults for Slider. */
export const SLIDER_STRINGS = {
  sliderMin: 'Minimum',
  sliderMax: 'Maximum',
} satisfies Partial<NishStrings>;

/** @internal Defaults for Accordion. */
export const ACCORDION_STRINGS = {
  accordion: 'Accordion',
} satisfies Partial<NishStrings>;

/** @internal Defaults for TimeField. */
export const TIME_STRINGS = {
  hour: 'Hour',
  minute: 'Minute',
  dayPeriod: 'AM/PM',
  invalidTime: 'Enter a valid time.',
} satisfies Partial<NishStrings>;

/** @internal Defaults for Tile, DashGrid, KpiStrip, Delta, DashEditGrid, DashEditControls. */
export const DASH_STRINGS = {
  tileOpen: 'Open',
  kpiTrend: (label) => `${label} trend`,
  deltaUp: 'up',
  deltaDown: 'down',
  deltaFlat: 'no change',
  dashEditLayout: 'Edit layout',
  dashDone: 'Done',
  dashAddWidget: 'Add widget',
  dashAddTitle: 'Add a widget',
  dashAddSubtitle: 'Hidden widgets and widgets that are not available yet',
  dashEditHint: 'Drag tiles to reorder them, or use the arrows. Sizes follow the screen.',
  dashMoveEarlier: (title) => `Move ${title} earlier`,
  dashMoveLater: (title) => `Move ${title} later`,
  dashHide: (title) => `Hide ${title}`,
  dashShow: 'Add',
  dashHidden: 'Hidden',
  dashMoved: (title, position, total) => `${title} moved to position ${position} of ${total}`,
  dashAllShown: 'Every widget is on the dashboard.',
  dashSize: (title, size) => `Change size of ${title}, now ${size}`,
  dashSizeChanged: (title, size) => `${title} is now ${size}`,
  dashSizeName: (span) => ({ s: 'Small', m: 'Medium', l: 'Large', xl: 'Extra large', full: 'Full width' })[span] ?? span,
  dashSettings: (title) => `Settings for ${title}`,
} satisfies Partial<NishStrings>;

/** @internal Defaults for AppearanceFields. */
export const APPEARANCE_STRINGS = {
  appearanceAccent: 'Accent color',
  appearanceAccentHint: 'Buttons, links, selection and the first chart series.',
  appearanceFont: 'Font',
  appearanceFontSample: 'Aa 0123 $1,950.00',
  appearanceTextSize: 'Text size',
  appearanceDensity: 'Density',
  appearanceDensityHint: 'Compact fits more on each screen.',
  appearanceMonoNumbers: 'Monospace numbers',
  appearanceMonoNumbersHint: 'Numbers line up in tables and headline figures.',
} satisfies Partial<NishStrings>;

/** @internal Defaults for ApprovalSheet and PasskeyPrompt. */
export const APPROVAL_STRINGS = {
  approvalTitle: 'Approve this action?',
  approvalApprove: 'Approve',
  approvalDeny: 'Deny',
  approvalClose: 'Close',
  approvalExpiresIn: (time) => `Expires in ${time}`,
  approvalExpired: 'This request expired. Start it again.',
  passkeyTitle: 'Confirm with your passkey',
  passkeyAction: 'Confirm',
  passkeyWaiting: 'Waiting for your passkey.',
  passkeyFailed: 'The passkey check did not finish. Try again.',
  passkeyUnsupported: 'This browser cannot use passkeys.',
  passkeyLocked: 'Too many tries. Wait a few minutes and try again.',
} satisfies Partial<NishStrings>;

/** ChatFileTile's kind labels (chatFileKind). */
const FILE_KIND_LABELS: Record<string, string> = {
  markdown: 'Markdown',
  code: 'Code',
  text: 'Text',
  image: 'Image',
  pdf: 'PDF',
  data: 'Data',
  other: 'File',
};

/** @internal Defaults for the chat kit (nish-ui/chat): the turns, ChatThinking, ToolCallGroup, ChatApprovalCard,
 *  ChatComposer and Markdown. */
export const CHAT_STRINGS = {
  chatAssistant: 'Assistant',
  chatTurnActions: 'Message actions',
  chatThinking: 'Thinking',
  chatThinkingLive: 'Thinking…',
  chatThoughtFor: (seconds) => `Thought for ${seconds}s`,
  chatUsedTools: (count) => (count === 1 ? 'Used 1 tool' : `Used ${count} tools`),
  chatUsingTools: (count) => (count === 1 ? 'Using 1 tool' : `Using ${count} tools`),
  chatSeconds: (seconds) => `${seconds}s`,
  chatMilliseconds: (ms) => `${ms} ms`,
  chatToolRunning: 'Running',
  chatToolOk: 'Succeeded',
  chatToolError: 'Failed',
  chatToolWaiting: 'Waiting',
  chatApprovalWaiting: 'Waiting for your approval',
  chatApprovalApproved: 'Approved',
  chatApprovalDenied: 'Denied',
  chatApprovalExpired: 'Expired',
  chatApprovalExpiresIn: (minutes) => `Expires in ${minutes} min`,
  chatReview: 'Review',
  chatDeny: 'Deny',
  chatMessage: 'Message',
  chatSend: 'Send',
  chatStop: 'Stop',
  chatSuggestions: 'Suggestions',
  chatRemoveAttachment: (title) => `Remove ${title}`,
  chatQuestionOther: 'Other',
  chatQuestionOtherPlaceholder: 'Type your answer',
  chatQuestionSubmit: 'Submit',
  chatQuestionSkip: 'Skip',
  chatQuestionSkipped: 'Skipped',
  markdownImage: (alt) => `Image: ${alt}`,
  markdownCode: 'Code',
  chatFileKind: (kind) => FILE_KIND_LABELS[kind] ?? FILE_KIND_LABELS.other!,
  chatFileOpen: (name) => `Open ${name}`,
  fileViewerMode: 'View',
  fileViewerRendered: 'Rendered',
  fileViewerSource: 'Source',
  fileViewerDownload: 'Download',
  fileViewerLoading: 'Loading the file',
  fileViewerNoPreview: 'This file has no preview here. Download it to open it.',
  fileViewerTruncated: (shown) => `Showing the first ${shown} characters.`,
  fileViewerEmpty: 'This file is empty.',
  chatPickerTitle: 'Options',
  chatVoiceDictate: 'Dictate',
  chatVoiceHint: 'Hold to talk, or tap to start and stop',
  chatVoiceListening: 'Listening…',
  chatTaskRunning: 'Running',
  chatTaskQueued: 'Queued',
  chatTaskWaiting: 'Waiting',
  chatTaskDone: 'Done',
  chatTaskFailed: 'Failed',
  chatTaskProgress: (title) => `${title} progress`,
} satisfies Partial<NishStrings>;

const AUTH_ERRORS: Record<AuthErrorCode, string> = {
  state: 'That sign-in took too long or was opened in another tab. Try again.',
  denied: 'Sign-in was canceled.',
  unverified: 'That Google account has no verified email address.',
  google: 'Google did not answer. Try again in a minute.',
  config: 'Sign-in is not set up for this app yet.',
  disabled: 'This account has been turned off.',
  mismatch: 'That email belongs to a different Google account here. Ask Nish.',
  rate: 'Too many tries. Wait a minute and try again.',
  sso: '',
  refused: 'This account cannot sign in here.',
};

/** @internal Defaults for SignInCard, NoAccessCard, UserMenu. */
export const AUTH_STRINGS = {
  signInTitle: (app) => `Sign in to ${app}`,
  signInBody: 'Use the Google account Nish added. Anyone else can sign in and ask for access.',
  signInWithGoogle: 'Sign in with Google',
  usePassword: 'Use the password instead',
  password: 'Password',
  signIn: 'Sign in',
  signingIn: 'Signing in',
  noAccessTitle: 'No access yet',
  noAccessBody: (email, app) => `You are signed in as ${email}, but this account cannot open ${app} yet.`,
  disabledBody: 'This account has been turned off. Ask Nish if that is a mistake.',
  requestAccess: 'Ask Nish for access',
  requestSent: 'Request sent. You will get access once Nish approves it.',
  switchAccount: 'Use another account',
  signOut: 'Sign out',
  rolesLabel: (roles) => `Roles: ${roles}`,
  accountMenu: 'Account',
  authError: (code) => AUTH_ERRORS[code] ?? '',
} satisfies Partial<NishStrings>;

/** Every English default. Built from the groups; components read their own groups through `useStrings`. */
export const DEFAULT_STRINGS: NishStrings = /* @__PURE__ */ Object.assign(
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
  CHAT_STRINGS,
) as NishStrings;

/* Compile-time completeness check: a key of NishStrings that no group defines makes this record non-empty and
 * fails to compile. */
type AllGroups =
    typeof OVERLAY_STRINGS
  & typeof SHELL_STRINGS
  & typeof STATUS_STRINGS
  & typeof THEME_STRINGS
  & typeof ERROR_STRINGS
  & typeof DISPLAY_STRINGS
  & typeof CALENDAR_VIEW_STRINGS
  & typeof FIELD_STRINGS
  & typeof FILTER_STRINGS
  & typeof PICKER_STRINGS
  & typeof MULTI_SELECT_STRINGS
  & typeof CAROUSEL_STRINGS
  & typeof COMMAND_STRINGS
  & typeof TABLE_STRINGS
  & typeof SETTINGS_STRINGS
  & typeof SPLIT_STRINGS
  & typeof MEDIA_STRINGS
  & typeof PLAYER_STRINGS
  & typeof PROGRESS_STRINGS
  & typeof FLOW_STRINGS
  & typeof CANVAS_STRINGS
  & typeof TOKEN_STRINGS
  & typeof INBOX_STRINGS
  & typeof PAGING_STRINGS
  & typeof FILE_STRINGS
  & typeof AVATAR_STRINGS
  & typeof SLIDER_STRINGS
  & typeof ACCORDION_STRINGS
  & typeof TIME_STRINGS
  & typeof AUTH_STRINGS
  & typeof DASH_STRINGS
  & typeof APPEARANCE_STRINGS
  & typeof APPROVAL_STRINGS
  & typeof CHAT_STRINGS;
const _complete: Record<Exclude<keyof NishStrings, keyof AllGroups>, never> = {};
void _complete;
