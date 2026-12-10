// nish-ui/chat: the chat kit. Turns, thinking, tool calls, the approval and result cards, the composer and safe
// Markdown. Generic and presentational: the app brings the data, the transport and the routes. Its own subpath, so
// the root entry never carries it.
export {
  UserTurn,
  AssistantTurn,
  AssistantMark,
  TurnActions,
  ChatThinking,
  ToolCallGroup,
  ChatApprovalCard,
  ChatResultCard,
  ChatAttachment,
  ChatQuestionCard,
  ChatComposer,
} from './components/chat';
export { PaperclipIcon } from './components/icons';
export type {
  UserTurnProps,
  AssistantTurnProps,
  AssistantMarkProps,
  TurnAction,
  TurnActionsProps,
  ChatThinkingProps,
  ToolCall,
  ToolCallGroupProps,
  ChatApprovalCardProps,
  ChatResultCardProps,
  ChatAttachmentProps,
  ChatQuestionOption,
  ChatQuestionCardProps,
  ChatComposerProps,
} from './components/chat';
export { approvalMinutesLeft, canSendChat, chatSecondsText, questionAnswers, toolCallTotals } from './components/chat-classes';
export type { ChatAttachmentKind, ToolCallState } from './components/chat-classes';
export { Markdown } from './components/markdown';
export type { MarkdownProps } from './components/markdown';
export { MARKDOWN_MAX, markdownHref, parseMarkdown } from './components/markdown-parse';
export type { MarkdownAlign, MarkdownBlock, MarkdownDoc, MarkdownInline, MarkdownListItem, MarkdownParseOptions } from './components/markdown-parse';
// Highlighting, file tiles and the file viewer.
export type { MarkdownCodeBlockInfo } from './components/markdown';
export { markdownCodeFile, markdownPlainText } from './components/markdown-parse';
export { highlightCode, highlightLanguage, HIGHLIGHT_CLASSES, HIGHLIGHT_MAX } from './components/highlight';
export type { HighlightToken, TokenKind } from './components/highlight';
export { ChatFileTile } from './components/chat-files';
export type { ChatFileTileProps } from './components/chat-files';
export { fileKindOf, fileLangOf, fileExtLabel } from './components/file-kind';
export type { ChatFileKind } from './components/file-kind';
export { FileViewer, FileViewerSheet, FILE_VIEWER_MAX } from './components/file-viewer';
export type { FileViewerProps, FileViewerSheetProps } from './components/file-viewer';
export { ChatPickerMenu, ChatVoiceButton, ChatStarter } from './components/chat';
export type {
  ChatPickerMenuProps,
  ChatPickerGroup,
  ChatPickerOption,
  ChatVoiceButtonProps,
  ChatStarterProps,
  ChatStarterGroup,
  ChatStarterItem,
} from './components/chat';
export { pickerMoveIndex, turnActionsRevealClass } from './components/chat-classes';
export type { TurnActionsReveal } from './components/chat-classes';
export { useDictation, useSpeech, pickSpeechVoice, DICTATION_MAX_MS } from './components/voice';
export type { Dictation, DictationOptions, Speech } from './components/voice';
