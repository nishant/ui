type Scheme = 'dark' | 'light';
interface ThemeDef {
  label: string;
  scheme: Scheme;
  colors: Record<string, string>;
}
declare const THEMES: Record<'dark' | 'light' | 'slate' | 'terminal' | 'mocha' | 'ocean' | 'contrast', ThemeDef>;

type AuthErrorCode = 'state' | 'denied' | 'unverified' | 'google' | 'config' | 'disabled' | 'sso' | 'mismatch' | 'rate' | 'refused';

interface NishStrings {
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

/** Theme switching shared by every nish.software page.
 *
 *  The choice ('system' or a theme name) lives in a `nish-theme` cookie on
 *  `.nish.software`, so picking dark on one subdomain applies on all of them. Another
 *  site shares it across its own subdomains with <html data-nish-domain="example.com">.
 *  Anywhere else (localhost, Electron, a host outside that domain) it falls back to
 *  localStorage. theme-init.js applies the same rules before first paint; this
 *  module takes over for runtime switching and keeps tabs and subdomains in sync.
 */

/** A shared theme, or an app's own one added with registerThemes(). */
type ThemeName = keyof typeof THEMES | (string & {});
type ThemeChoice = ThemeName | 'system';
interface ThemePreset {
    id: ThemeName;
    label: string;
    scheme: Scheme;
    colors: Record<string, string>;
}
declare const PRESETS: ThemePreset[];
type Listener = (choice: ThemeChoice, theme: ThemeName) => void;
/** Let an app offer its own themes next to the shared ones. Call it before
 *  initTheme(), and set the same map on window.__nishExtraThemes before theme-init.js
 *  runs, so the first paint knows them too. */
declare function registerThemes(themes: Record<string, Scheme>): void;
declare function isThemeName(v: unknown): v is ThemeName;
/** The saved choice; 'system' when nothing (valid) is saved. */
declare function getThemeChoice(): ThemeChoice;
/** What a choice renders as on this page. */
declare function resolveTheme(choice?: ThemeChoice): ThemeName;
declare function schemeOf(theme: ThemeName): Scheme;
/** Paint a choice onto <html> without saving it. */
declare function applyTheme(choice?: ThemeChoice): ThemeName;
/** Save a choice everywhere it can be read back, then apply it. */
declare function setThemeChoice(choice: ThemeChoice): ThemeName;
/** Current value of a token on <html>, e.g. readToken('chart-1') for canvas charts. */
declare function readToken(name: string): string;
/** Subscribe to theme changes; returns an unsubscribe function. */
declare function onThemeChange(fn: Listener): () => void;
/** The order a one-button toggle steps through. */
declare const TOGGLE_ORDER: ThemeChoice[];
/** One-button toggle for static pages: system → light → dark → system. A preset
 *  chosen elsewhere steps to 'system'. */
declare function cycleTheme(): ThemeChoice;
/** Words mountThemeToggle uses for the three one-button choices. */
type ThemeToggleLabels = Partial<Record<'system' | 'light' | 'dark', string>>;
interface MountThemeToggleOptions {
    /** Replace the words "System", "Light" and "Dark" in the button's label, e.g. for
     *  another language. The label reads "Theme: Light. Switch to Dark". */
    labels?: ThemeToggleLabels;
    /** Replace the label sentence: `themeToggleLabel(current, next)`. Defaults to THEME_STRINGS. */
    strings?: Partial<Pick<NishStrings, 'themeToggleLabel'>>;
    /** The words after a preset saved on another site: "Theme: Mocha (set on another site). …".
     *  Default "set on another site". */
    elsewhereLabel?: string;
    /** Also show the current choice as a word after the icon (System, Light, Dark, or a
     *  preset's name such as "Mocha" when one was saved on another site): a
     *  <span data-theme-word aria-hidden="true">, kept in sync on click and on theme
     *  changes. aria-label and title stay as they are. Style the button with
     *  .nish-theme-btn--labelled. */
    showLabel?: boolean;
}
/** Turn any button on a static page into the one-button theme toggle (system → light
 *  → dark → system). It fills the button with the three icons (only the current one
 *  shows), sets `data-choice`, keeps `aria-label` and `title` saying what is on and
 *  what a click does ("Theme: Light. Switch to Dark"; a preset saved on another site
 *  reads "Theme: Mocha (set on another site). Switch to System"), cycles on click and
 *  follows changes from other tabs and subdomains. Returns a cleanup function.
 *
 *  ```html
 *  <button class="nish-theme-btn" id="theme"></button>
 *  <script type="module">
 *    import { initTheme, mountThemeToggle } from './nish/theme.js';
 *    initTheme();
 *    mountThemeToggle(document.getElementById('theme'));
 *  </script>
 *  ```
 */
declare function mountThemeToggle(button: HTMLElement, opts?: MountThemeToggleOptions): () => void;
type StaticToastTone = 'neutral' | 'ok' | 'warn' | 'loss' | 'info';
interface ShowToastOptions {
    /** Border tint: ok, warn, loss or info (the /30 tint border). Default neutral. */
    tone?: StaticToastTone;
    /** Milliseconds before it hides itself, or 'sticky' to stay until dismissed. Default
     *  6000. The timer pauses while the toast is hovered or holds focus, so a keyboard
     *  user can reach a link inside it. */
    duration?: number | 'sticky';
    /** One text action after the message: a link (href) or a button (onClick). Clicking
     *  it hides the toast. An href goes through safeUrl(): a javascript: or data: URL
     *  drops the action. */
    action?: {
        label: string;
        href?: string;
        onClick?: () => void;
    };
    /** Accessible name of the dismiss button. Default DISPLAY_STRINGS.dismiss ("Dismiss"). */
    dismissLabel?: string;
    /** Strings for this toast (another language): `dismiss`. `dismissLabel` wins when both are given. */
    strings?: Partial<Pick<NishStrings, 'dismiss'>>;
}
/** Show one toast on a static page: a .nish-toast inside a single role="status"
 *  aria-live="polite" region (created on first use). A new toast replaces the one on
 *  screen. content is text, or a Node for markup (a <strong>, a link): text is never
 *  parsed as HTML. Same policy as the React toast: the timer pauses on hover and on
 *  focus. Returns a function that hides it now. Needs nish-components.css. */
declare function showToast(content: string | Node, opts?: ShowToastOptions): () => void;
interface ConfirmDialogOptions {
    /** The question, e.g. "Save before closing?". Also the dialog's name. */
    title: string;
    /** What happens if they confirm: text, or a Node for markup (never parsed as HTML). */
    body?: string | Node;
    /** The confirm button's label: a verb that names the action. Default "Confirm". */
    confirmLabel?: string;
    /** The cancel button's label. Default OVERLAY_STRINGS.cancel ("Cancel"). */
    cancelLabel?: string;
    /** Strings for this dialog (another language): `cancel`. `cancelLabel` wins when both are given. */
    strings?: Partial<Pick<NishStrings, 'cancel'>>;
    /** danger: a red confirm button, and focus starts on Cancel (as in the React
     *  ConfirmDialog). Without it: an accent confirm button that takes the first focus. */
    tone?: 'danger' | 'primary';
}
/** A yes-or-no question in place of `window.confirm`, for pages without React: a
 *  native <dialog class="nish-dialog"> opened with showModal(), so the browser traps
 *  focus and makes the page inert. Resolves true on the confirm button, false on Cancel,
 *  Escape or a backdrop click; then the dialog is removed and focus returns to the
 *  element that had it. Escape does not reach the page's own key handlers. Needs
 *  nish-components.css. */
declare function confirmDialog(opts: ConfirmDialogOptions): Promise<boolean>;
/** Escape for .nish-tooltip triggers under root (default document): pressing it hides
 *  the open tip until the pointer leaves or focus moves away, as the React Tooltip does.
 *  Also links a .nish-tooltip-content without an id to its trigger by aria-describedby.
 *  The tips show and hide on hover and focus with CSS alone; this only adds Escape.
 *  Returns a function that removes the listeners. */
declare function mountTooltips(root?: Document | HTMLElement): () => void;
/** Open a <dialog class="nish-sheet"> as a modal bottom sheet (a centered panel from
 *  640px): showModal, Escape and a backdrop click close it, a downward swipe on the handle
 *  or header closes it on touch, `[data-sheet-close]` elements inside close it, and focus
 *  returns to the element that opened it. The exit animation plays before the dialog
 *  closes (none under reduced motion). The dialog's own `close` event still fires. Returns
 *  a function that closes the sheet. Needs nish-components.css. */
declare function openSheet(dialog: HTMLDialogElement): () => void;
/** Publish an element's height as a CSS variable on <html> (the static twin of
 *  useHeightVar): `mountHeightVar(nav, '--nish-bottom-nav-h')`. Written now and on every
 *  resize; removed when the element is hidden (height 0) and by the returned cleanup. */
declare function mountHeightVar(el: HTMLElement, name: string): () => void;
/** Toggle `data-stuck` on a position:sticky element while it is stuck to its `top`: the page
 *  (or a scrolling ancestor) has scrolled and the element rests at its sticky `top`. Not
 *  stuck at scroll 0, when the element is not position:sticky, or once its container has
 *  carried it past the top. Nothing is inserted into the DOM, so flex and grid parents are
 *  unaffected. An IntersectionObserver (its root margin cut 1px below the sticky `top`)
 *  and scroll events trigger the check; the `top` is re-read on resize and `<html>` style
 *  changes. Style `.nish-sticky[data-stuck]` or your own. `onChange` is called with every
 *  change. Returns a function that stops watching. */
declare function mountStuck(el: HTMLElement, onChange?: (stuck: boolean) => void): () => void;
interface MountScrollspyOptions {
    /** Pixels from the top of the viewport where a section counts as current. Default: the
     *  `--nish-header-h` variable plus the nav's own height plus 8. */
    offset?: number;
    /** Publish the nav's height as `--nish-sticky-extra`. Default true; a non-sticky nav passes
     *  false so it does not touch a value another sticky nav publishes. */
    height?: boolean;
}
/** Scrollspy for a `.nish-subnav`: each `a[href^="#"]` maps to the element with that id.
 *  The link whose section is current gets `aria-current="true"` (the last section whose top
 *  has passed the offset, the first one at the top of the page), is scrolled into view
 *  inside the nav, and the nav gets `data-at-start` / `data-at-end` for its edge fades.
 *  Publishes the nav's height as `--nish-sticky-extra` so `.nish-scroll-target` clears it.
 *  Returns a function that removes everything; its `lock(id)` keeps that section's link current until the user scrolls. */
declare function mountScrollspy(nav: HTMLElement, o?: MountScrollspyOptions): (() => void) & {
    lock: (id: string) => void;
};
/** Persist a checklist: the `input[type=checkbox]` inside each `li[data-id]` of `list` is
 *  saved to localStorage under `list.dataset.store` (a JSON array of checked ids) and
 *  restored now. Updates the `.nish-checklist-progress` element before the list (or the
 *  first one in its parent) to "{done} of {total}" and its `--p` meter. Without
 *  `data-store` it still counts. Storage failures are ignored. Returns a function that
 *  removes the listener. Pass `format` for another language than "{done} of {total}". */
declare function mountChecklist(list: HTMLElement, opts?: {
    format?: (done: number, total: number) => string;
}): () => void;
/** For pages without a framework: apply now and start syncing. */
declare function initTheme(): ThemeName;

export { PRESETS, TOGGLE_ORDER, applyTheme, confirmDialog, cycleTheme, getThemeChoice, initTheme, isThemeName, mountChecklist, mountHeightVar, mountScrollspy, mountStuck, mountThemeToggle, mountTooltips, onThemeChange, openSheet, readToken, registerThemes, resolveTheme, schemeOf, setThemeChoice, showToast };
export type { ConfirmDialogOptions, MountScrollspyOptions, MountThemeToggleOptions, ShowToastOptions, StaticToastTone, ThemeChoice, ThemeName, ThemePreset, ThemeToggleLabels };
