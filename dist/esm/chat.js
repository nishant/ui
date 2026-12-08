// src/chat.ts
import {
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
  ChatComposer
} from "./components/chat.js";
import { PaperclipIcon } from "./components/icons.js";
import { approvalMinutesLeft, canSendChat, chatSecondsText, questionAnswers, toolCallTotals } from "./components/chat-classes.js";
import { Markdown } from "./components/markdown.js";
import { MARKDOWN_MAX, markdownHref, parseMarkdown } from "./components/markdown-parse.js";
import { markdownCodeFile, markdownPlainText } from "./components/markdown-parse.js";
import { highlightCode, highlightLanguage, HIGHLIGHT_CLASSES, HIGHLIGHT_MAX } from "./components/highlight.js";
import { ChatFileTile } from "./components/chat-files.js";
import { fileKindOf, fileLangOf, fileExtLabel } from "./components/file-kind.js";
import { FileViewer, FileViewerSheet, FILE_VIEWER_MAX } from "./components/file-viewer.js";
import { ChatPickerMenu, ChatVoiceButton, ChatStarter } from "./components/chat.js";
import { pickerMoveIndex, turnActionsRevealClass } from "./components/chat-classes.js";
import { useDictation, useSpeech, pickSpeechVoice, DICTATION_MAX_MS } from "./components/voice.js";
export {
  AssistantMark,
  AssistantTurn,
  ChatApprovalCard,
  ChatAttachment,
  ChatComposer,
  ChatFileTile,
  ChatPickerMenu,
  ChatQuestionCard,
  ChatResultCard,
  ChatStarter,
  ChatThinking,
  ChatVoiceButton,
  DICTATION_MAX_MS,
  FILE_VIEWER_MAX,
  FileViewer,
  FileViewerSheet,
  HIGHLIGHT_CLASSES,
  HIGHLIGHT_MAX,
  MARKDOWN_MAX,
  Markdown,
  PaperclipIcon,
  ToolCallGroup,
  TurnActions,
  UserTurn,
  approvalMinutesLeft,
  canSendChat,
  chatSecondsText,
  fileExtLabel,
  fileKindOf,
  fileLangOf,
  highlightCode,
  highlightLanguage,
  markdownCodeFile,
  markdownHref,
  markdownPlainText,
  parseMarkdown,
  pickSpeechVoice,
  pickerMoveIndex,
  questionAnswers,
  toolCallTotals,
  turnActionsRevealClass,
  useDictation,
  useSpeech
};
