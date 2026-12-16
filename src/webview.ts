import * as vscode from 'vscode';
import type { SelectedCodeContext } from './types';

type ModelFieldSpec = {
  key: string;
  label: string;
  placeholder?: string;
  secret?: boolean;
  inputType?: 'text' | 'number';
  help?: string;
};

type ProviderSpec = {
  id: string;
  label: string;
  fields: ModelFieldSpec[];
  note?: string;
  comingSoon?: boolean;
};

type ModelFamilySpec = {
  label: string;
  providers: ProviderSpec[];
};

const AGORA_LOGO_MARK = `
<svg width="50" height="50" viewBox="0 0 50 50" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <path d="M24.9924 36.0241C22.81 36.0241 20.6766 35.3775 18.862 34.1662C17.0474 32.9548 15.6331 31.2331 14.798 29.2187C13.9628 27.2043 13.7443 24.9878 14.17 22.8493C14.5958 20.7109 15.6467 18.7466 17.1899 17.2048C18.7331 15.6631 20.6992 14.6131 22.8397 14.1878C24.9802 13.7624 27.1988 13.9807 29.2151 14.8151C31.2314 15.6495 32.9547 17.0625 34.1672 18.8754C35.3797 20.6883 36.0268 22.8196 36.0268 25C36.0239 27.9229 34.8604 30.7251 32.7917 32.7919C30.7229 34.8587 27.918 36.0211 24.9924 36.0241ZM37.8416 8.93956L37.6736 9.1634L37.5056 9.38724L37.2815 9.21936L37.0687 9.05148C34.5373 7.14076 31.5875 5.85883 28.4626 5.31148C25.3376 4.76414 22.1272 4.96708 19.0963 5.90355C16.0653 6.84003 13.3007 8.48318 11.0306 10.6974C8.76056 12.9117 7.05008 15.6335 6.04036 18.6383C5.03063 21.6431 4.75062 24.8447 5.22343 27.9789C5.69624 31.1131 6.90831 34.0901 8.75962 36.6641C10.6109 39.2381 13.0484 41.3354 15.8708 42.7828C18.6933 44.2303 21.8198 44.9864 24.9924 44.9888C29.356 45.0014 33.6015 43.5732 37.0687 40.9261L37.2815 40.7694L37.5056 40.5904L37.6736 40.8254L37.8416 41.0492C38.5966 42.0901 39.5544 42.9677 40.6575 43.6293C41.7606 44.2909 42.9862 44.7229 44.2606 44.8993L45 45V5L44.2606 5.10073C42.9873 5.27635 41.7624 5.70686 40.6595 6.36647C39.5565 7.02608 38.5981 7.90124 37.8416 8.93956Z" fill="#00C2FF"/>
</svg>`;

const DEFAULT_MODEL_CONFIG = {
  mode: 'cascading',
  avatarEnabled: false,
  stt: {
    provider: 'deepgram',
    fields: {
      model: 'nova-3',
      language: 'en',
      smartFormat: 'true',
      punctuation: 'true',
    },
  },
  llm: {
    provider: 'openai',
    fields: {
      model: 'gpt-4o-mini',
      temperature: '0.7',
      topP: '0.95',
      maxTokens: '1024',
    },
  },
  tts: {
    provider: 'minimax',
    fields: {
      model: 'speech_2_6_turbo',
      voiceId: 'English_captivating_female1',
      groupId: 'default',
      url: 'wss://api.uw.minimax.io/ws/v1/t2a_v2',
    },
  },
  mllm: {
    provider: 'openai-realtime',
    fields: {
      model: 'gpt-4o-realtime-preview',
    },
  },
} as const;

const MODEL_UI_SPEC: Record<string, ModelFamilySpec> = {
  stt: {
    label: 'Speech-to-Text',
    providers: [
      { id: 'deepgram', label: 'Deepgram', fields: [
        { key: 'apiKey', label: 'API key', secret: true, placeholder: 'Optional for managed nova-3' },
        { key: 'model', label: 'Model', placeholder: 'nova-3' },
        { key: 'language', label: 'Language', placeholder: 'en' },
        { key: 'smartFormat', label: 'Smart format', placeholder: 'true', help: 'true or false' },
        { key: 'punctuation', label: 'Punctuation', placeholder: 'true', help: 'true or false' },
      ] },
      { id: 'ares', label: 'ARES', comingSoon: true, fields: [
        { key: 'language', label: 'Language', placeholder: 'en' },
      ] },
      { id: 'assemblyai', label: 'AssemblyAI', comingSoon: true, fields: [
        { key: 'apiKey', label: 'API key', secret: true },
        { key: 'language', label: 'Language', placeholder: 'en' },
      ] },
      { id: 'amazon', label: 'Amazon Transcribe', comingSoon: true, fields: [
        { key: 'accessKey', label: 'Access key', secret: true },
        { key: 'secretKey', label: 'Secret key', secret: true },
        { key: 'region', label: 'Region', placeholder: 'us-east-1' },
        { key: 'language', label: 'Language', placeholder: 'en-US' },
      ] },
      { id: 'google', label: 'Google', comingSoon: true, fields: [
        { key: 'apiKey', label: 'API key', secret: true },
        { key: 'language', label: 'Language', placeholder: 'en-US' },
      ] },
      { id: 'microsoft', label: 'Microsoft Azure', comingSoon: true, fields: [
        { key: 'key', label: 'Key', secret: true },
        { key: 'region', label: 'Region', placeholder: 'eastus' },
        { key: 'language', label: 'Language', placeholder: 'en-US' },
      ] },
      { id: 'openai', label: 'OpenAI Whisper', comingSoon: true, fields: [
        { key: 'apiKey', label: 'API key', secret: true },
        { key: 'model', label: 'Model', placeholder: 'whisper-1' },
        { key: 'language', label: 'Language', placeholder: 'en' },
      ] },
      { id: 'sarvam', label: 'Sarvam', comingSoon: true, fields: [
        { key: 'apiKey', label: 'API key', secret: true },
        { key: 'language', label: 'Language', placeholder: 'en' },
        { key: 'model', label: 'Model', placeholder: 'saaras:v1' },
      ] },
      { id: 'speechmatics', label: 'Speechmatics', comingSoon: true, fields: [
        { key: 'apiKey', label: 'API key', secret: true },
        { key: 'language', label: 'Language', placeholder: 'en' },
        { key: 'model', label: 'Model', placeholder: 'enhanced' },
      ] },
    ],
  },
  llm: {
    label: 'Large Language Model',
    providers: [
      { id: 'openai', label: 'OpenAI', fields: [
        { key: 'apiKey', label: 'API key', secret: true, placeholder: 'Optional for managed presets' },
        { key: 'model', label: 'Model', placeholder: 'gpt-4o-mini' },
        { key: 'temperature', label: 'Temperature', inputType: 'number', placeholder: '0.7' },
        { key: 'topP', label: 'Top P', inputType: 'number', placeholder: '0.95' },
        { key: 'maxTokens', label: 'Max tokens', inputType: 'number', placeholder: '1024' },
      ] },
      { id: 'azure-openai', label: 'Azure OpenAI', comingSoon: true, fields: [
        { key: 'apiKey', label: 'API key', secret: true },
        { key: 'model', label: 'Model', placeholder: 'gpt-4' },
        { key: 'resourceName', label: 'Resource name', placeholder: 'my-resource' },
        { key: 'deploymentName', label: 'Deployment name', placeholder: 'gpt-4-deployment' },
        { key: 'apiVersion', label: 'API version', placeholder: '2024-08-01-preview' },
      ] },
      { id: 'anthropic', label: 'Anthropic', comingSoon: true, fields: [
        { key: 'apiKey', label: 'API key', secret: true },
        { key: 'model', label: 'Model', placeholder: 'claude-3-5-sonnet-20241022' },
      ] },
      { id: 'gemini', label: 'Google Gemini', comingSoon: true, fields: [
        { key: 'apiKey', label: 'API key', secret: true },
        { key: 'model', label: 'Model', placeholder: 'gemini-2.0-flash' },
      ] },
      { id: 'groq', label: 'Groq', comingSoon: true, fields: [
        { key: 'apiKey', label: 'API key', secret: true },
        { key: 'model', label: 'Model', placeholder: 'llama-3.1-70b-versatile' },
      ] },
      { id: 'vertex-ai', label: 'Vertex AI', comingSoon: true, fields: [
        { key: 'apiKey', label: 'API key', secret: true },
        { key: 'model', label: 'Model', placeholder: 'gemini-2.0-flash' },
        { key: 'projectId', label: 'Project ID', placeholder: 'my-project' },
        { key: 'location', label: 'Location', placeholder: 'us-central1' },
      ] },
      { id: 'amazon-bedrock', label: 'Amazon Bedrock', comingSoon: true, fields: [
        { key: 'apiKey', label: 'API key', secret: true },
        { key: 'model', label: 'Model', placeholder: 'anthropic.claude-3-5-sonnet-20240620-v1:0' },
        { key: 'url', label: 'URL', placeholder: 'https://bedrock-runtime.us-east-1.amazonaws.com' },
      ] },
      { id: 'dify', label: 'Dify', comingSoon: true, fields: [
        { key: 'apiKey', label: 'API key', secret: true },
        { key: 'url', label: 'URL', placeholder: 'https://api.dify.ai' },
      ] },
      { id: 'custom', label: 'Custom LLM', comingSoon: true, fields: [
        { key: 'apiKey', label: 'API key', secret: true, placeholder: 'Optional' },
        { key: 'model', label: 'Model', placeholder: 'model-name' },
        { key: 'url', label: 'URL', placeholder: 'https://your-endpoint.example.com' },
        { key: 'vendor', label: 'Vendor hint', placeholder: 'custom' },
      ] },
    ],
  },
  tts: {
    label: 'Text-to-Speech',
    providers: [
      { id: 'minimax', label: 'MiniMax', fields: [
        { key: 'key', label: 'API key', secret: true, placeholder: 'Optional for managed model' },
        { key: 'groupId', label: 'Group ID', placeholder: 'default' },
        { key: 'model', label: 'Model', placeholder: 'speech_2_6_turbo' },
        { key: 'voiceId', label: 'Voice ID', placeholder: 'English_captivating_female1' },
        { key: 'url', label: 'URL', placeholder: 'wss://api.uw.minimax.io/ws/v1/t2a_v2' },
      ] },
      { id: 'openai', label: 'OpenAI', comingSoon: true, fields: [
        { key: 'apiKey', label: 'API key', secret: true, placeholder: 'Optional for managed tts-1' },
        { key: 'voice', label: 'Voice', placeholder: 'alloy' },
        { key: 'model', label: 'Model', placeholder: 'tts-1' },
      ] },
      { id: 'elevenlabs', label: 'ElevenLabs', comingSoon: true, fields: [
        { key: 'key', label: 'API key', secret: true },
        { key: 'modelId', label: 'Model ID', placeholder: 'eleven_flash_v2_5' },
        { key: 'voiceId', label: 'Voice ID', placeholder: 'pNInz6obpgDQGcFmaJgB' },
        { key: 'sampleRate', label: 'Sample rate', inputType: 'number', placeholder: '24000' },
      ] },
      { id: 'cartesia', label: 'Cartesia', comingSoon: true, fields: [
        { key: 'apiKey', label: 'API key', secret: true },
        { key: 'voiceId', label: 'Voice ID', placeholder: 'voice-id-here' },
        { key: 'modelId', label: 'Model ID', placeholder: 'sonic-2' },
      ] },
      { id: 'deepgram', label: 'Deepgram', comingSoon: true, fields: [
        { key: 'apiKey', label: 'API key', secret: true },
        { key: 'model', label: 'Model', placeholder: 'aura-2-thalia-en' },
      ] },
      { id: 'google', label: 'Google', comingSoon: true, fields: [
        { key: 'key', label: 'API key', secret: true },
        { key: 'voiceName', label: 'Voice name', placeholder: 'en-US-Wavenet-D' },
        { key: 'languageCode', label: 'Language code', placeholder: 'en-US' },
      ] },
      { id: 'amazon', label: 'Amazon Polly', comingSoon: true, fields: [
        { key: 'accessKey', label: 'Access key', secret: true },
        { key: 'secretKey', label: 'Secret key', secret: true },
        { key: 'region', label: 'Region', placeholder: 'us-east-1' },
        { key: 'voiceId', label: 'Voice ID', placeholder: 'Joanna' },
      ] },
      { id: 'microsoft', label: 'Microsoft Azure', comingSoon: true, fields: [
        { key: 'key', label: 'Key', secret: true },
        { key: 'region', label: 'Region', placeholder: 'eastus' },
        { key: 'voiceName', label: 'Voice name', placeholder: 'en-US-JennyNeural' },
      ] },
      { id: 'hume', label: 'Hume AI', comingSoon: true, fields: [
        { key: 'key', label: 'API key', secret: true },
        { key: 'configId', label: 'Config ID', placeholder: 'optional' },
      ] },
      { id: 'murf', label: 'Murf', comingSoon: true, fields: [
        { key: 'key', label: 'API key', secret: true },
        { key: 'voiceId', label: 'Voice ID', placeholder: 'Ariana' },
        { key: 'style', label: 'Style', placeholder: 'Conversational' },
      ] },
      { id: 'rime', label: 'Rime', comingSoon: true, fields: [
        { key: 'key', label: 'API key', secret: true },
        { key: 'speaker', label: 'Speaker', placeholder: 'speaker-id' },
        { key: 'modelId', label: 'Model ID', placeholder: 'optional' },
        { key: 'lang', label: 'Language', placeholder: 'en' },
      ] },
      { id: 'fish-audio', label: 'Fish Audio', comingSoon: true, fields: [
        { key: 'key', label: 'API key', secret: true },
        { key: 'referenceId', label: 'Reference ID', placeholder: 'reference-id' },
      ] },
      { id: 'sarvam', label: 'Sarvam', comingSoon: true, fields: [
        { key: 'key', label: 'API key', secret: true },
        { key: 'speaker', label: 'Speaker', placeholder: 'anushka' },
        { key: 'targetLanguageCode', label: 'Target language', placeholder: 'en-IN' },
      ] },
    ],
  },
  mllm: {
    label: 'Realtime Speech',
    providers: [
      { id: 'openai-realtime', label: 'OpenAI Realtime', fields: [
        { key: 'apiKey', label: 'API key', secret: true },
        { key: 'model', label: 'Model', placeholder: 'gpt-4o-realtime-preview' },
      ] },
      { id: 'gemini-live', label: 'Gemini Live', comingSoon: true, fields: [
        { key: 'apiKey', label: 'API key', secret: true },
        { key: 'model', label: 'Model', placeholder: 'gemini-live-2.5-flash' },
        { key: 'voice', label: 'Voice', placeholder: 'Aoede' },
        { key: 'instructions', label: 'Instructions', placeholder: 'Optional' },
      ] },
      { id: 'vertex-ai-live', label: 'Gemini Live via Vertex AI', comingSoon: true, fields: [
        { key: 'model', label: 'Model', placeholder: 'gemini-live-2.5-flash-preview-native-audio-09-2025' },
        { key: 'projectId', label: 'Project ID', placeholder: 'my-project' },
        { key: 'location', label: 'Location', placeholder: 'us-central1' },
        { key: 'adcCredentialsString', label: 'ADC credentials', placeholder: 'JSON credentials string' },
        { key: 'voice', label: 'Voice', placeholder: 'Aoede' },
        { key: 'instructions', label: 'Instructions', placeholder: 'Optional' },
      ] },
      { id: 'xai-grok', label: 'xAI Grok Realtime', comingSoon: true, fields: [
        { key: 'apiKey', label: 'API key', secret: true },
        { key: 'voice', label: 'Voice', placeholder: 'eve' },
        { key: 'language', label: 'Language', placeholder: 'en' },
        { key: 'sampleRate', label: 'Sample rate', inputType: 'number', placeholder: '24000' },
      ] },
    ],
  },
  avatar: {
    label: 'Avatar',
    providers: [
      { id: 'liveavatar', label: 'LiveAvatar', comingSoon: true, fields: [
        { key: 'apiKey', label: 'API key', secret: true },
        { key: 'quality', label: 'Quality', placeholder: 'medium' },
        { key: 'agoraUid', label: 'Agora UID', placeholder: 'unique uid' },
        { key: 'avatarId', label: 'Avatar ID', placeholder: 'optional' },
      ], note: 'Use with cascading models only.' },
      { id: 'heygen', label: 'HeyGen', comingSoon: true, fields: [
        { key: 'apiKey', label: 'API key', secret: true },
        { key: 'quality', label: 'Quality', placeholder: 'medium' },
        { key: 'agoraUid', label: 'Agora UID', placeholder: 'unique uid' },
        { key: 'avatarId', label: 'Avatar ID', placeholder: 'optional' },
      ], note: 'HeyGen is the legacy LiveAvatar name.' },
      { id: 'akool', label: 'Akool', comingSoon: true, fields: [
        { key: 'apiKey', label: 'API key', secret: true },
        { key: 'avatarId', label: 'Avatar ID', placeholder: 'optional' },
      ] },
      { id: 'anam', label: 'Anam', comingSoon: true, fields: [
        { key: 'apiKey', label: 'API key', secret: true },
        { key: 'personaId', label: 'Persona ID', placeholder: 'optional' },
      ] },
      { id: 'generic', label: 'Generic Avatar', comingSoon: true, fields: [
        { key: 'apiKey', label: 'API key', secret: true },
        { key: 'apiBaseUrl', label: 'API base URL', placeholder: 'https://provider.example.com' },
        { key: 'avatarId', label: 'Avatar ID', placeholder: 'avatar-id' },
        { key: 'agoraUid', label: 'Agora UID', placeholder: 'unique uid' },
        { key: 'agoraAppId', label: 'Agora App ID', placeholder: 'optional' },
        { key: 'agoraChannel', label: 'Agora Channel', placeholder: 'optional' },
        { key: 'agoraToken', label: 'Agora Token', placeholder: 'optional' },
      ] },
    ],
  },
};

// ── Public entry point ────────────────────────────────────────────────────────

export function buildHtml(webview: vscode.Webview, sel: SelectedCodeContext | null, rtcSdkUri: string, _rtmSdkUri: string, hasCredentials = false): string {
  const nonce = nid();

  // Serialize selection into a JS literal embedded directly in the <script> block.
  // Arrives synchronously — no postMessage race is possible.
  const selJson = jsonForScript(sel);

  const csp = [
    `default-src 'none'`,
    `script-src 'nonce-${nonce}' ${webview.cspSource}`,
    `style-src 'unsafe-inline'`,
    `img-src ${webview.cspSource} data:`,
    `connect-src https: wss:`,
    `media-src *`,
  ].join('; ');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="${csp}">
  <title>Agora Mentor</title>
  ${css()}
  <script src="${rtcSdkUri}"></script>
  <script src="${_rtmSdkUri}"></script>
</head>
<body>
${htmlBody(hasCredentials)}
<script nonce="${nonce}">
(function () {
'use strict';

// ── Data from extension (baked into HTML at generation time) ──
var SEL = ${selJson};
var MODEL_SPEC = ${jsonForScript(MODEL_UI_SPEC)};
var DEFAULT_MODEL_CONFIG = ${jsonForScript(DEFAULT_MODEL_CONFIG)};

// ── VS Code API ───────────────────────────────────────────────
var vscode = acquireVsCodeApi();

// ── State ─────────────────────────────────────────────────────
var state = {
  action:      'explain',
  phase:       'idle',
  sessionMode: null,   // 'voice' | 'chat' | null
  session:     null,
  muted:       false,
  transcript:  [],
  inProgress:  null,
  modelConfig: clone(DEFAULT_MODEL_CONFIG),
};

// ── DOM helpers ───────────────────────────────────────────────
function $  (id)    { return document.getElementById(id); }
function txt(id, v) { var el = $(id); if (el) el.textContent = v; }

var savedState = typeof vscode.getState === 'function' ? vscode.getState() : null;
if (savedState) {
  state.action      = savedState.action      || state.action;

  state.sessionMode = savedState.sessionMode || state.sessionMode;
  // Session tokens are never restored from persisted webview state.
  state.muted       = !!savedState.muted;
  state.transcript  = Array.isArray(savedState.transcript) ? savedState.transcript : [];
  state.inProgress  = savedState.inProgress  || null;
  state.modelConfig = withoutSecrets(normalizeModelConfig(savedState.modelConfig));
}

function withoutSecrets(config) {
  var clean = clone(config);
  ['stt', 'llm', 'tts', 'mllm', 'avatar'].forEach(function(family) {
    if (!clean[family]) return;
    ['apiKey', 'key', 'secretKey', 'accessKey', 'adcCredentialsString'].forEach(function(key) {
      delete clean[family].fields[key];
    });
  });
  return clean;
}

// Immediately replace any saved state from older versions that included tokens/keys.
persistState();

function persistState() {
  if (typeof vscode.setState === 'function') {
    vscode.setState({
      action:      state.action,
      phase:       state.phase,
      sessionMode: state.sessionMode,
      muted:       state.muted,
      transcript:  state.transcript,
      inProgress:  state.inProgress,
      modelConfig: withoutSecrets(state.modelConfig),
    });
  }
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function normalizeProviderSelection(selection, fallback) {
  var merged = clone(fallback);
  if (!selection || typeof selection !== 'object') return merged;
  if (typeof selection.provider === 'string' && selection.provider) {
    merged.provider = selection.provider;
  }
  if (selection.fields && typeof selection.fields === 'object') {
    merged.fields = Object.assign({}, merged.fields, selection.fields);
  }
  return merged;
}

function normalizeModelConfig(config) {
  var src = config && typeof config === 'object' ? config : {};
  return {
    mode: src.mode === 'realtime' ? 'realtime' : 'cascading',
    avatarEnabled: !!src.avatarEnabled,
    stt: normalizeProviderSelection(src.stt, DEFAULT_MODEL_CONFIG.stt),
    llm: normalizeProviderSelection(src.llm, DEFAULT_MODEL_CONFIG.llm),
    tts: normalizeProviderSelection(src.tts, DEFAULT_MODEL_CONFIG.tts),
    mllm: normalizeProviderSelection(src.mllm, DEFAULT_MODEL_CONFIG.mllm),
    avatar: src.avatar ? normalizeProviderSelection(src.avatar, {
      provider: 'liveavatar',
      fields: { quality: 'medium' },
    }) : undefined,
  };
}

// ── Render ────────────────────────────────────────────────────
function render() {
  var has = SEL && SEL.selectedText;

  txt('sel-code',       has ? SEL.selectedText : 'Select code in the editor, then right-click > Ask About Selection.');
  txt('sel-summary',    has ? SEL.characterCount + ' chars  ' + (SEL.language || '') : 'No selection');
  txt('sel-file',       has ? SEL.fileName : '—');
  txt('sel-lines',      has ? 'L' + (SEL.startLine + 1) + '-' + (SEL.endLine + 1) : '—');
  txt('ws-name',        has ? SEL.workspaceName : '—');
  txt('prompt-preview', has ? buildPrompt() : 'Select code to see the prompt.');

  var pill = $('status-pill');
  if (pill) {
    pill.textContent = { idle: 'Ready', starting: 'Starting', live: 'Live', error: 'Error' }[state.phase] || 'Ready';
    pill.className   = 'pill ' + state.phase;
  }

  var sessionActive = state.phase === 'starting' || state.phase === 'live';
  var comingSoon    = hasComingSoonProvider();

  var openVoiceBtn = $('btn-open-browser');
  var openChatBtn  = $('btn-open-chat');
  var stopBtn      = $('btn-stop');
  if (openVoiceBtn) openVoiceBtn.disabled = !has || sessionActive || comingSoon;
  if (openChatBtn)  openChatBtn.disabled  = !has || sessionActive || comingSoon;
  if (stopBtn)      stopBtn.disabled      = state.phase !== 'live';

  var csHint = $('coming-soon-hint');
  if (csHint) csHint.style.display = comingSoon ? 'block' : 'none';

  document.querySelectorAll('[data-action]').forEach(function (btn) {
    btn.classList.toggle('active', btn.getAttribute('data-action') === state.action);
  });

  // Voice panel (mic hint) — only in voice mode while live
  var vp = $('voice-panel');
  if (vp) vp.style.display = (state.phase === 'live' && state.sessionMode === 'voice') ? 'flex' : 'none';

  // Show transcript section only in voice mode (or when no mode is set)
  var transcriptSection = $('transcript-section');
  if (transcriptSection) transcriptSection.style.display = state.sessionMode === 'chat' ? 'none' : '';

  // Show chat section only in chat mode
  var chatSection = $('chat-section');
  if (chatSection) chatSection.style.display = state.sessionMode === 'chat' ? '' : 'none';

  renderTranscript();
  renderChatMessages();
}

function renderModelControls() {
  var root = $('model-config');
  if (!root) return;

  root.innerHTML = '';

  var modeRow = document.createElement('div');
  modeRow.className = 'model-row';

  var modeLabel = document.createElement('label');
  modeLabel.className = 'model-field model-mode';

  var modeTitle = document.createElement('span');
  modeTitle.className = 'model-label';
  modeTitle.textContent = 'Mode';
  modeLabel.appendChild(modeTitle);

  var modeSelect = document.createElement('select');
  modeSelect.id = 'model-mode';
  [
    { value: 'cascading', label: 'Cascading voice' },
    { value: 'realtime', label: 'Realtime speech' },
  ].forEach(function (opt) {
    var o = document.createElement('option');
    o.value = opt.value;
    o.textContent = opt.label;
    modeSelect.appendChild(o);
  });
  modeSelect.value = state.modelConfig.mode;
  modeSelect.addEventListener('change', function () {
    state.modelConfig.mode = modeSelect.value === 'realtime' ? 'realtime' : 'cascading';
    if (state.modelConfig.mode === 'realtime') {
      state.modelConfig.avatarEnabled = false;
    }
    persistState();
    renderModelControls();
  });
  modeLabel.appendChild(modeSelect);

  var modeHelp = document.createElement('p');
  modeHelp.className = 'model-help';
  modeHelp.textContent = state.modelConfig.mode === 'realtime'
    ? 'Realtime mode uses a single MLLM model and skips STT / LLM / TTS.'
    : 'Cascading mode lets you mix STT, LLM, TTS, and optional avatar providers.';

  modeRow.appendChild(modeLabel);
  root.appendChild(modeRow);
  root.appendChild(modeHelp);

  if (state.modelConfig.mode === 'cascading') {
    var avatarToggle = document.createElement('label');
    avatarToggle.className = 'model-field model-toggle';

    var avatarTitle = document.createElement('span');
    avatarTitle.className = 'model-label';
    avatarTitle.textContent = 'Avatar';
    avatarToggle.appendChild(avatarTitle);

    var avatarBadge = document.createElement('span');
    avatarBadge.className = 'coming-soon-badge';
    avatarBadge.textContent = 'Coming Soon';
    avatarToggle.appendChild(avatarBadge);

    root.appendChild(avatarToggle);
  }

  var families = state.modelConfig.mode === 'realtime'
    ? ['mllm']
    : ['stt', 'llm', 'tts'].concat(state.modelConfig.avatarEnabled ? ['avatar'] : []);

  families.forEach(function (familyKey) {
    root.appendChild(renderFamilySection(familyKey));
  });
}

function renderFamilySection(familyKey) {
  if (familyKey === 'avatar' && !state.modelConfig.avatar) {
    state.modelConfig.avatar = {
      provider: 'liveavatar',
      fields: { quality: 'medium', apiKey: '', agoraUid: '' },
    };
  }
  var familySpec = MODEL_SPEC[familyKey];
  var providerSpec = findProviderSpec(familyKey, state.modelConfig[familyKey].provider);

  var section = document.createElement('details');
  section.className = 'model-family';
  if (familyKey === 'mllm' || (familyKey === 'avatar' && state.modelConfig.avatarEnabled)) {
    section.open = true;
  }

  var summary = document.createElement('summary');
  summary.className = 'model-family-summary';

  var summaryText = document.createElement('div');
  summaryText.className = 'model-family-summary-text';

  var title = document.createElement('h3');
  title.textContent = familyKey === 'mllm' ? 'Which MLLM?' : familySpec.label;
  summaryText.appendChild(title);

  var subtitle = document.createElement('p');
  subtitle.textContent = providerSpec.label + defaultSuffixForProvider(familyKey, providerSpec.id);
  summaryText.appendChild(subtitle);

  var chevron = document.createElement('span');
  chevron.className = 'model-family-chevron';
  chevron.textContent = '▾';

  summary.appendChild(summaryText);
  summary.appendChild(chevron);
  section.appendChild(summary);

  var body = document.createElement('div');
  body.className = 'model-family-body';

  var providerLabel = document.createElement('label');
  providerLabel.className = 'model-field model-provider';

  var providerTitle = document.createElement('span');
  providerTitle.className = 'model-label';
  providerTitle.textContent = 'Provider';
  providerLabel.appendChild(providerTitle);

  var providerSelect = document.createElement('select');
  providerSelect.setAttribute('data-family', familyKey);
  familySpec.providers.forEach(function (provider) {
    var opt = document.createElement('option');
    opt.value = provider.id;
    opt.textContent = provider.comingSoon ? provider.label + ' — Coming Soon' : provider.label;
    if (provider.comingSoon) opt.disabled = true;
    providerSelect.appendChild(opt);
  });

  providerSelect.value = state.modelConfig[familyKey].provider;
  providerSelect.addEventListener('change', function () {
    var nextProvider = providerSelect.value;
    state.modelConfig[familyKey].provider = nextProvider;
    state.modelConfig[familyKey].fields = defaultFieldsForProvider(familyKey, nextProvider);
    persistState();
    renderModelControls();
  });
  providerLabel.appendChild(providerSelect);
  body.appendChild(providerLabel);

  var note = providerSpec.note;
  if (note) {
    var noteEl = document.createElement('p');
    noteEl.className = 'model-help';
    noteEl.textContent = note;
    body.appendChild(noteEl);
  }

  if (familyKey === 'mllm') {
    var mllmHint = document.createElement('p');
    mllmHint.className = 'model-help';
    mllmHint.textContent = 'Pick one realtime model. OpenAI Realtime is selected by default.';
    body.appendChild(mllmHint);
  }

  var fieldsWrap = document.createElement('div');
  fieldsWrap.className = 'model-fields';
  providerSpec.fields.forEach(function (fieldSpec) {
    fieldsWrap.appendChild(renderModelField(familyKey, fieldSpec));
  });

  body.appendChild(fieldsWrap);
  section.appendChild(body);
  return section;
}

function renderModelField(familyKey, fieldSpec) {
  var label = document.createElement('label');
  label.className = 'model-field';

  var title = document.createElement('span');
  title.className = 'model-label';
  title.textContent = fieldSpec.label + (fieldSpec.secret ? ' *' : '');
  label.appendChild(title);

  var input = document.createElement('input');
  input.type = fieldSpec.secret ? 'password' : (fieldSpec.inputType || 'text');
  input.placeholder = fieldSpec.placeholder || '';
  input.value = String(state.modelConfig[familyKey].fields[fieldSpec.key] || '');
  input.setAttribute('data-family', familyKey);
  input.setAttribute('data-key', fieldSpec.key);
  input.addEventListener('input', function () {
    setModelField(familyKey, fieldSpec.key, input.value);
  });
  label.appendChild(input);

  if (fieldSpec.help) {
    var help = document.createElement('span');
    help.className = 'model-help-inline';
    help.textContent = fieldSpec.help;
    label.appendChild(help);
  }

  return label;
}

function hasComingSoonProvider() {
  var cfg = state.modelConfig;
  if (cfg.mode === 'realtime') {
    return !!findProviderSpec('mllm', cfg.mllm.provider).comingSoon;
  }
  return (
    !!findProviderSpec('stt', cfg.stt.provider).comingSoon ||
    !!findProviderSpec('llm', cfg.llm.provider).comingSoon ||
    !!findProviderSpec('tts', cfg.tts.provider).comingSoon ||
    (cfg.avatarEnabled && !!findProviderSpec('avatar', (cfg.avatar || { provider: 'liveavatar' }).provider).comingSoon)
  );
}

function findProviderSpec(familyKey, providerId) {
  var providers = MODEL_SPEC[familyKey].providers;
  for (var i = 0; i < providers.length; i++) {
    if (providers[i].id === providerId) return providers[i];
  }
  return providers[0];
}

function defaultFieldsForProvider(familyKey, providerId) {
  var spec = findProviderSpec(familyKey, providerId);
  var fields = {};
  spec.fields.forEach(function (fieldSpec) {
    fields[fieldSpec.key] = '';
  });
  return fields;
}

function defaultSuffixForProvider(familyKey, providerId) {
  if (familyKey === 'stt' && providerId === 'deepgram') return ' · Agora managed default';
  if (familyKey === 'llm' && providerId === 'openai') return ' · Agora managed default';
  if (familyKey === 'tts' && providerId === 'minimax') return ' · Agora managed default';
  if (familyKey === 'mllm' && providerId === 'openai-realtime') return ' · Agora realtime default';
  return '';
}

function setModelField(familyKey, key, value) {
  state.modelConfig[familyKey].fields[key] = value;
  persistState();
}

// ── Prompt ────────────────────────────────────────────────────
function buildPrompt() {
  var s = SEL;
  if (!s) return '';
  var hints = {
    'explain':   'Explain what this code does, its control flow, and any tradeoffs.',
    'find-bugs': 'Identify bugs, edge cases, and reliability risks.',
    'refactor':  'Suggest a cleaner, more maintainable version.',
    'tests':     'Propose tests that protect the current behaviour.',
    'summarize': 'Summarise the code in concise developer-friendly language.',
  };
  var lines = [
    'You are a senior software mentor. Be practical and precise.',
    '',
    'Task: ' + (hints[state.action] || hints['explain']),
    '',
    'Workspace: ' + s.workspaceName,
    'File: '      + s.filePath,
    'Language: '  + s.language,
    'Lines '      + (s.startLine + 1) + '-' + (s.endLine + 1),
    '',
    'Selected code:',
    s.selectedText.trim(),
  ];
  if (s.surroundingText) lines.push('', 'Surrounding context:', s.surroundingText.trim());
  return lines.join('\\n');
}

// ── Buttons ───────────────────────────────────────────────────
document.querySelectorAll('[data-action]').forEach(function (btn) {
  btn.addEventListener('click', function () {
    state.action = btn.getAttribute('data-action');
    document.querySelectorAll('[data-action]').forEach(function (b) {
      b.classList.toggle('active', b === btn);
    });
    persistState();
    render();
  });
});

if ($('btn-open-browser')) {
  $('btn-open-browser').addEventListener('click', function () {
    state.sessionMode = 'voice';
    vscode.postMessage({
      type: 'start-session',
      mode: 'voice',
      action: state.action,
      prompt: buildPrompt(),
      modelConfig: state.modelConfig,
    });
  });
}

if ($('btn-open-chat')) {
  $('btn-open-chat').addEventListener('click', function () {
    state.sessionMode = 'chat';
    vscode.postMessage({
      type: 'start-session',
      mode: 'chat',
      action: state.action,
      prompt: buildPrompt(),
      modelConfig: state.modelConfig,
    });
  });
}

if ($('btn-stop')) {
  $('btn-stop').addEventListener('click', function () {
    leaveRtm();
    // Keep sessionMode so the chat panel stays visible after stop for reading history.
    // It resets when the next session starts (session-live handler).
    vscode.postMessage({ type: 'stop-session' });
  });
}

if ($('btn-copy')) {
  $('btn-copy').addEventListener('click', function () {
    var p = buildPrompt();
    if (!p) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(p).then(function () {
        vscode.postMessage({ type: 'toast', text: 'Prompt copied.' });
      });
    }
  });
}

// ── Messages from extension ───────────────────────────────────
window.addEventListener('message', function (ev) {
  var msg = ev.data;
  switch (msg.type) {
    case 'session-phase':
      state.phase = msg.phase;
      txt('status-text', msg.text || '');
      persistState();
      render();
      break;
    case 'session-live':
      state.phase       = 'live';
      state.session     = msg.session;
      state.sessionMode = msg.mode || 'voice';   // reset to the new session's mode
      state.transcript  = [];
      state.inProgress  = null;
      txt('status-text', state.sessionMode === 'chat'
        ? 'Chat session live — type below to talk to the AI Mentor.'
        : 'Session live — speak in the browser window.');
      persistState();
      render();
      joinRtmOnly(msg.session);
      break;
    case 'session-error':
      state.phase = 'error';
      txt('status-text', msg.text || 'Something went wrong.');
      persistState();
      render();
      break;
    case 'transcript':
      appendTranscript(msg.role, msg.text, msg.turnId, msg.isFinal);
      break;
  }
});

// ── Transcript ────────────────────────────────────────────────
function appendTranscript(role, text, turnId, isFinal) {
  if (!text) return;

  var entry = {
    role: role || 'system',
    text: String(text),
    turnId: turnId != null ? String(turnId) : null,
    isFinal: !!isFinal,
    createdAt: Date.now(),
  };

  var transcript = state.transcript.slice();

  // When a user/system message arrives, finalize any streaming assistant entries
  // that were interrupted and will never receive their final:true event.
  if (entry.role !== 'assistant') {
    for (var k = 0; k < transcript.length; k++) {
      if (transcript[k] && transcript[k].role === 'assistant' && !transcript[k].isFinal) {
        transcript[k] = Object.assign({}, transcript[k], { isFinal: true });
      }
    }
  }

  // Update an existing entry in-place when the turnId matches (streaming chunks
  // for the same turn, or the final event closing a turn already in the list).
  if (entry.turnId !== null) {
    for (var i = 0; i < transcript.length; i++) {
      if (transcript[i] && transcript[i].role === entry.role && transcript[i].turnId === entry.turnId) {
        transcript[i] = entry;
        state.transcript = transcript;
        state.inProgress = (entry.role === 'assistant' && !entry.isFinal) ? entry : null;
        persistState();
        renderTranscript();
        renderChatMessages();
        return;
      }
    }
  }

  // First time we see this entry — add it to the list immediately so it is
  // never lost, even if the final:true event is delayed or never arrives.
  transcript.push(entry);
  state.transcript = transcript;
  state.inProgress = (entry.role === 'assistant' && !entry.isFinal) ? entry : null;
  persistState();
  renderTranscript();
  renderChatMessages();
}

function renderTranscript() {
  var list = $('transcript-list');
  if (!list) return;

  list.innerHTML = '';

  var entries = state.transcript.slice();

  if (entries.length === 0) {
    var empty = document.createElement('p');
    empty.className = 'empty';
    empty.textContent = 'Your conversation will appear here once a session starts.';
    list.appendChild(empty);
    return;
  }

  entries.forEach(function (entry, idx) {
    var el = document.createElement('div');
    el.className = 'transcript-entry ' + (entry.role || 'system') +
      (!entry.isFinal ? ' streaming' : '');

    var rl = document.createElement('span');
    rl.className = 'role';
    rl.textContent = entry.role === 'assistant' ? 'AI' : (entry.role === 'user' ? 'You' : 'System');

    var meta = document.createElement('span');
    meta.className = 'time';
    meta.textContent = entry.createdAt
      ? new Date(entry.createdAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
      : '';

    var p = document.createElement('p');
    p.textContent = entry.text;

    el.appendChild(rl);
    if (meta.textContent) el.appendChild(meta);
    el.appendChild(p);
    list.appendChild(el);
  });

  // Scroll the last entry into view within the VS Code sidebar (no internal scrollbox)
  var last = list.lastElementChild;
  if (last) last.scrollIntoView({ block: 'nearest' });
}

// ── Agora RTM (transcript only — audio lives in the browser companion) ─────────
var rtmClient = null, rtmJoined = false;

async function joinRtmOnly(session) {
  if (!session || !session.appId || !session.rtmToken || !session.channel || !session.clientUid) return;
  if (typeof AgoraRTM === 'undefined' || !AgoraRTM.RTM) return;
  try {
    rtmClient = new AgoraRTM.RTM(session.appId, String(session.clientUid));
    await rtmClient.login({ token: session.rtmToken });
    await rtmClient.subscribe(session.channel);
    rtmJoined = true;
    rtmClient.addEventListener('message', handleRtmMessage);
    syncChatInput();
  } catch (_) {}
}

function handleRtmMessage(event) {
  try {
    var payload = event && event.message;
    var text = typeof payload === 'string' ? payload : new TextDecoder('utf-8').decode(payload);
    var msg = JSON.parse(text);
    var obj = msg.object || '';
    if (obj === 'assistant.transcription') {
      if (msg.text) appendTranscript('assistant', msg.text, msg.turn_id, !!msg.final);
    } else if (obj === 'user.transcription') {
      if (msg.text && msg.final) appendTranscript('user', msg.text, msg.turn_id, true);
    }
  } catch (_) {}
}

function leaveRtm() {
  if (rtmClient && rtmJoined) {
    try { rtmClient.removeEventListener('message', handleRtmMessage); } catch (_) {}
    try { rtmClient.logout(); } catch (_) {}
    rtmJoined = false;
    rtmClient = null;
  }
  // Mark any in-progress streaming entries as final — they're already in transcript.
  var hadStreaming = state.transcript.some(function (e) { return e && !e.isFinal; });
  if (hadStreaming) {
    state.transcript = state.transcript.map(function (e) {
      return (e && !e.isFinal) ? Object.assign({}, e, { isFinal: true }) : e;
    });
  }
  state.inProgress = null;
  persistState();
  renderTranscript();
  renderChatMessages();
  syncChatInput();
}

// ── Text chat ─────────────────────────────────────────────────
function syncChatInput() {
  var input  = $('chat-input');
  var btn    = $('chat-send-btn');
  var active = !!(rtmClient && rtmJoined) && state.sessionMode === 'chat';
  if (input) input.disabled = !active;
  if (btn)   btn.disabled   = !active;
}

function sendChatMessage() {
  var input = $('chat-input');
  if (!input) return;
  var text = input.value.trim();
  if (!text) return;
  if (state.phase !== 'live' || state.sessionMode !== 'chat') return;

  input.value = '';
  input.style.height = '';

  // The extension calls agentThink(); Agora then emits a user.transcription via RTM
  // which appendTranscript picks up — no need for an optimistic push that would duplicate it.
  vscode.postMessage({ type: 'chat-message', text: text });
}

// ── Chat panel renderer ────────────────────────────────────────
function renderChatMessages() {
  var list = $('chat-messages');
  if (!list) return;

  list.innerHTML = '';

  var entries = state.transcript.slice();

  if (entries.length === 0) {
    var empty = document.createElement('p');
    empty.className = 'empty';
    empty.textContent = 'Send a message below to start the conversation.';
    list.appendChild(empty);
    return;
  }

  entries.forEach(function (entry, idx) {
    var bubble = document.createElement('div');
    bubble.className = 'chat-bubble ' + (entry.role || 'system') +
      (!entry.isFinal ? ' streaming' : '');

    var meta = document.createElement('div');
    meta.className = 'chat-bubble-meta';
    meta.textContent = entry.role === 'assistant' ? 'AI Mentor' : (entry.role === 'user' ? 'You' : 'System');
    if (entry.createdAt) {
      var time = document.createElement('span');
      time.style.fontWeight = '400';
      time.style.opacity = '.6';
      time.textContent = new Date(entry.createdAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
      meta.appendChild(time);
    }

    var body = document.createElement('div');
    body.className = 'chat-bubble-body';
    body.textContent = entry.text;

    bubble.appendChild(meta);
    bubble.appendChild(body);
    list.appendChild(bubble);
  });

  list.scrollTop = list.scrollHeight;
}

if ($('chat-send-btn')) {
  $('chat-send-btn').addEventListener('click', sendChatMessage);
}

if ($('chat-input')) {
  $('chat-input').addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendChatMessage();
    }
  });
  $('chat-input').addEventListener('input', function () {
    this.style.height = '';
    this.style.height = Math.min(this.scrollHeight, 96) + 'px';
  });
}

// ── Boot ──────────────────────────────────────────────────────
renderModelControls();
render();

}());
</script>
</body>
</html>`;
}

// ── HTML body ─────────────────────────────────────────────────────────────────

function htmlBody(hasCredentials: boolean): string {
  const setupBanner = hasCredentials ? '' : `
  <section class="card setup-card">
    <div class="setup-body">
      <div class="setup-icon">🔑</div>
      <div class="setup-content">
        <p class="setup-title">Connect your Agora account to get started</p>
        <ol class="setup-steps">
          <li>Sign up at <strong>Agora Console</strong> — it's free</li>
          <li>Create a project, then copy your <strong>App ID</strong> and <strong>App Certificate</strong></li>
          <li>Paste them in <strong>VS Code Settings → Agora Mentor</strong></li>
        </ol>
        <div class="setup-actions">
          <a class="btn-setup-primary" href="https://sso.agora.io/en/signup/" target="_blank" rel="noopener">Sign up free ↗</a>
        </div>
      </div>
    </div>
  </section>`;

  return `
<div class="layout">

  <header class="header">
    <div class="brand">
      <span class="logo" aria-hidden="true">${AGORA_LOGO_MARK}</span>
      <div class="brand-copy">
        <span class="brand-name">Agora Mentor</span>
        <span class="brand-subtitle">Conversational AI</span>
      </div>
    </div>
    <div class="header-right">
      <span class="pill" id="status-pill">Ready</span>
      <a class="btn-console" href="https://console.agora.io/" target="_blank" rel="noopener" title="Agora Console">Console ↗</a>
    </div>
  </header>

${setupBanner}

  <section class="card">
    <div class="card-header">
      <h2>Selected Code</h2>
      <span class="meta-row">
        <span id="sel-file">—</span> &nbsp;·&nbsp;
        <span id="sel-lines">—</span> &nbsp;·&nbsp;
        <span id="ws-name">—</span>
      </span>
    </div>
    <div class="code-label"><span id="sel-summary">No selection</span></div>
    <pre class="code-block" id="sel-code">Select code in the editor, then right-click → Ask About Selection.</pre>
  </section>

  <section class="card">
    <div class="card-header"><h2>Focus</h2></div>
    <div class="action-row">
      <button data-action="explain"   class="action-btn active">Explain</button>
      <button data-action="find-bugs" class="action-btn">Find Bugs</button>
      <button data-action="refactor"  class="action-btn">Refactor</button>
      <button data-action="tests"     class="action-btn">Tests</button>
      <button data-action="summarize" class="action-btn">Summarize</button>
    </div>
  </section>

  <section class="card">
    <div class="card-header">
      <h2>Models</h2>
      <span class="meta-row">Choose the Agora provider stack you want to run</span>
    </div>
    <div class="model-config" id="model-config"></div>
  </section>

  <section class="card">
    <div class="card-header">
      <h2>Prompt Preview</h2>
      <button class="btn-ghost" id="btn-copy">Copy</button>
    </div>
    <pre class="code-block small" id="prompt-preview">Select code to see the prompt.</pre>
  </section>

  <section class="card">
    <div class="card-header"><h2>Session</h2></div>
    <div class="action-row session-action-row">
      <button class="btn-primary" id="btn-open-browser">&#127908; Open Mic in Browser</button>
      <button class="btn-primary"  id="btn-open-chat">&#128172; Open Chat</button>
      <button class="btn-danger"  id="btn-stop" disabled>&#9632; Stop</button>
    </div>
    <p class="coming-soon-hint" id="coming-soon-hint" style="display:none">One or more selected providers are not yet available. Switch to the default Agora-managed providers to start a session.</p>
    <p class="status-text" id="status-text">Ready to start.</p>
    <div id="voice-panel" style="display:none" class="voice-panel">
      <p class="voice-hint">&#9989; Session running — speak in the browser window. Transcript appears below.</p>
    </div>
  </section>

  <section class="card transcript-card" id="transcript-section">
    <div class="card-header"><h2>Transcript</h2></div>
    <div class="transcript-list" id="transcript-list">
      <p class="empty">Your conversation will appear here once a session starts.</p>
    </div>
  </section>

  <section class="card chat-section" id="chat-section" style="display:none">
    <div class="card-header">
      <h2>Chat</h2>
      <span class="meta-row">Text conversation with your AI Mentor</span>
    </div>
    <div class="chat-messages" id="chat-messages">
      <p class="empty">Send a message below to start the conversation.</p>
    </div>
    <div class="chat-input-row">
      <textarea
        id="chat-input"
        class="chat-textarea"
        placeholder="Ask a question… (Enter ↵ to send, Shift+Enter for new line)"
        rows="1"
        disabled
      ></textarea>
      <button class="chat-send-btn" id="chat-send-btn" disabled title="Send message">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <path d="M14.5 1.5L1 6.5L6.5 9L9 14.5L14.5 1.5Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>
          <path d="M6.5 9L9.5 6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
        </svg>
      </button>
    </div>
  </section>

</div>`;
}

// ── CSS ───────────────────────────────────────────────────────────────────────

function css(): string {
  return `<style>
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
body{
  font-family:var(--vscode-font-family,ui-sans-serif,system-ui,sans-serif);
  font-size:var(--vscode-font-size,13px);
  color:var(--vscode-foreground,#cdd9f0);
  background:var(--vscode-editor-background,#1e1e1e);
  padding:12px;
}
.layout{display:grid;gap:10px}
.header{
  display:flex;align-items:center;justify-content:space-between;gap:12px;
  padding:12px 14px;
  background:
    radial-gradient(circle at top left, rgba(0,194,255,.18), transparent 42%),
    linear-gradient(180deg, rgba(255,255,255,.05), rgba(255,255,255,.02)),
    var(--vscode-sideBar-background,#252526);
  border-radius:14px;
  border:1px solid rgba(0,194,255,.18);
  box-shadow:0 10px 30px rgba(0,0,0,.22);
}
.brand{display:flex;align-items:center;gap:10px;min-width:0}
.logo{display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;flex:0 0 auto}
.logo svg{width:40px;height:40px;display:block;filter:drop-shadow(0 0 10px rgba(0,194,255,.25))}
.brand-copy{display:flex;flex-direction:column;gap:2px;min-width:0}
.brand-name{font-weight:800;font-size:14px;letter-spacing:-.01em}
.brand-subtitle{font-size:11px;color:var(--vscode-descriptionForeground,#888);text-transform:uppercase;letter-spacing:.12em}
.header-right{display:flex;align-items:center;gap:8px;flex-shrink:0}
.pill{
  font-size:11px;font-weight:700;padding:4px 10px;border-radius:999px;
  background:rgba(0,194,255,.12);border:1px solid rgba(0,194,255,.22);color:#7ce7ff;
}
.btn-console{
  font-size:10px;font-weight:600;padding:3px 8px;border-radius:5px;
  border:1px solid rgba(255,255,255,.1);color:var(--vscode-descriptionForeground,#888);
  text-decoration:none;white-space:nowrap;
}
.btn-console:hover{background:rgba(255,255,255,.07);color:var(--vscode-foreground,#cdd9f0)}
.setup-card{border-color:rgba(0,194,255,.25);background:
  linear-gradient(135deg,rgba(0,194,255,.06),rgba(160,123,255,.04)),
  var(--vscode-sideBar-background,#252526)}
.setup-body{display:flex;gap:12px;padding:14px}
.setup-icon{font-size:22px;flex-shrink:0;margin-top:1px}
.setup-content{display:grid;gap:10px;min-width:0}
.setup-title{font-size:13px;font-weight:700;color:var(--vscode-foreground,#cdd9f0);line-height:1.4;margin:0}
.setup-steps{
  margin:0;padding-left:18px;display:grid;gap:5px;
  font-size:12px;line-height:1.5;color:var(--vscode-descriptionForeground,#888);
}
.setup-steps strong{color:var(--vscode-foreground,#cdd9f0)}
.setup-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:2px}
.btn-setup-primary{
  display:inline-block;padding:7px 14px;border-radius:7px;border:0;
  font-size:12px;font-weight:700;cursor:pointer;text-decoration:none;
  background:#00c2ff;color:#07101d;
}
.btn-setup-primary:hover{opacity:.88}
.btn-setup-secondary{
  appearance:none;padding:7px 14px;border-radius:7px;font-size:12px;font-weight:600;
  cursor:pointer;background:rgba(255,255,255,.06);
  border:1px solid rgba(255,255,255,.12);color:var(--vscode-foreground,#cdd9f0);
}
.btn-setup-secondary:hover{background:rgba(255,255,255,.1)}
.pill.live    {background:rgba(77,209,122,.14);color:#5ce189;border-color:rgba(77,209,122,.26)}
.pill.starting{background:rgba(255,176,32,.14);color:#ffc14d;border-color:rgba(255,176,32,.26)}
.pill.error   {background:rgba(255,107,122,.14);color:#ff8090;border-color:rgba(255,107,122,.26)}
.pill.idle,.pill.ready{background:rgba(0,194,255,.12);border-color:rgba(0,194,255,.22);color:#7ce7ff}
.card{
  background:
    linear-gradient(180deg, rgba(255,255,255,.04), rgba(255,255,255,.02)),
    var(--vscode-sideBar-background,#252526);
  border:1px solid rgba(255,255,255,.08);
  border-radius:14px;overflow:hidden;
  box-shadow:0 8px 20px rgba(0,0,0,.12);
}
.card-header{
  display:flex;align-items:center;justify-content:space-between;
  padding:8px 12px;
  border-bottom:1px solid var(--vscode-panel-border,rgba(255,255,255,.08));
}
.card-header h2{
  font-size:11px;font-weight:600;text-transform:uppercase;
  letter-spacing:.06em;opacity:.65;
}
.meta-row{font-size:11px;color:var(--vscode-descriptionForeground,#888)}
.code-label{
  padding:5px 12px;font-size:11px;
  color:var(--vscode-descriptionForeground,#888);
  border-bottom:1px solid var(--vscode-panel-border,rgba(255,255,255,.06));
}
.code-block{
  margin:0;padding:12px;
  font-family:var(--vscode-editor-font-family,'SF Mono',Menlo,monospace);
  font-size:12px;line-height:1.55;white-space:pre-wrap;word-break:break-word;
  max-height:260px;overflow:auto;
}
.code-block.small{max-height:130px;font-size:11.5px;opacity:.85}
.action-row{display:flex;flex-wrap:wrap;gap:6px;padding:10px 12px}
.action-btn{
  appearance:none;border:1px solid rgba(255,255,255,.1);border-radius:6px;
  padding:5px 11px;font-size:12px;font-weight:500;cursor:pointer;
  background:rgba(255,255,255,.05);color:var(--vscode-foreground,#cdd9f0);
}
.action-btn:hover {background:rgba(255,255,255,.1)}
.action-btn.active{background:rgba(124,221,255,.15);border-color:rgba(124,221,255,.4);color:#7cddff}
.btn-primary{
  appearance:none;border:0;border-radius:6px;padding:8px 16px;
  font-size:13px;font-weight:600;cursor:pointer;background:#7cddff;color:#07101d;
}
.btn-primary:hover:not(:disabled){opacity:.88}
.btn-primary:disabled{opacity:.35;cursor:not-allowed}
.btn-danger{
  appearance:none;border:0;border-radius:6px;padding:8px 14px;
  font-size:13px;font-weight:600;cursor:pointer;background:#ff6b7a;color:#fff;
}
.btn-danger:hover:not(:disabled){opacity:.88}
.btn-danger:disabled{opacity:.35;cursor:not-allowed}
.btn-ghost{
  appearance:none;border:1px solid rgba(255,255,255,.1);border-radius:5px;
  padding:4px 10px;font-size:11px;cursor:pointer;background:transparent;
  color:var(--vscode-foreground,#cdd9f0);
}
.btn-ghost:hover{background:rgba(255,255,255,.07)}
.status-text{padding:6px 12px 10px;font-size:12px;color:var(--vscode-descriptionForeground,#888)}
.voice-panel{padding:10px 12px;flex-direction:column;gap:10px}
.voice-hint{font-size:12px;color:var(--vscode-descriptionForeground,#888);line-height:1.5}
.model-config{padding:10px 12px 12px;display:grid;gap:10px}
.model-row{display:grid;gap:8px}
.model-family{
  border-top:1px solid var(--vscode-panel-border,rgba(255,255,255,.06));
  padding-top:2px;
}
.model-family:first-of-type{border-top:0}
.model-family-summary{
  list-style:none;
  cursor:pointer;
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:12px;
  padding:10px 0;
}
.model-family-summary::-webkit-details-marker{display:none}
.model-family-summary-text{display:grid;gap:4px;min-width:0}
.model-family-summary h3{font-size:13px;font-weight:700;color:var(--vscode-foreground,#cdd9f0)}
.model-family-summary p{font-size:11px;line-height:1.4;color:var(--vscode-descriptionForeground,#888)}
.model-family-chevron{font-size:12px;color:var(--vscode-descriptionForeground,#888);transition:transform .16s ease}
.model-family[open] .model-family-chevron{transform:rotate(180deg)}
.model-family-body{display:grid;gap:10px;padding:0 0 12px}
.model-fields{display:grid;gap:8px}
.model-field{display:grid;gap:6px}
.model-toggle{grid-template-columns:1fr auto;align-items:center}
.model-field select,.model-field input{
  appearance:none;
  width:100%;
  border:1px solid rgba(255,255,255,.1);
  border-radius:6px;
  padding:7px 10px;
  background:rgba(255,255,255,.04);
  color:var(--vscode-foreground,#cdd9f0);
  font:inherit;
}
.model-field select:focus,.model-field input:focus{
  outline:none;
  border-color:rgba(124,221,255,.45);
  box-shadow:0 0 0 1px rgba(124,221,255,.14);
}
.model-mode{width:100%}
.model-provider{min-width:230px}
.model-label{font-size:11px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--vscode-descriptionForeground,#888)}
.model-help{font-size:11px;line-height:1.45;color:var(--vscode-descriptionForeground,#888)}
.model-help-inline{font-size:10.5px;line-height:1.35;color:var(--vscode-descriptionForeground,#888);margin-top:-2px}
.coming-soon-badge{font-size:9px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--vscode-descriptionForeground,#888);background:rgba(128,128,128,.15);border:1px solid rgba(128,128,128,.3);border-radius:3px;padding:1px 5px}
.coming-soon-hint{font-size:11px;line-height:1.45;color:var(--vscode-editorWarning-foreground,#cca700);margin:6px 0 0;padding:6px 10px;background:rgba(204,167,0,.08);border-left:3px solid currentColor;border-radius:0 4px 4px 0}
.transcript-card{}
.transcript-list{padding:10px 12px 28px;display:grid;gap:8px}
.empty{font-size:12px;color:var(--vscode-descriptionForeground,#888);padding:4px 0}
.transcript-entry{border-radius:8px;padding:9px 11px;background:rgba(255,255,255,.04)}
.transcript-entry.user     {background:rgba(124,221,255,.07)}
.transcript-entry.assistant{background:rgba(160,123,255,.07)}
.transcript-entry.streaming{opacity:.75}
@keyframes blink{0%,100%{opacity:.5}50%{opacity:1}}
.transcript-entry.streaming::after{
  content:'●';display:inline-block;margin-left:6px;font-size:9px;
  color:var(--vscode-descriptionForeground,#888);animation:blink 1.1s ease-in-out infinite;
}
.transcript-entry .time{
  float:right;
  font-size:10px;
  color:var(--vscode-descriptionForeground,#888);
  margin-top:1px;
}
.transcript-entry .role{
  display:block;font-size:10px;font-weight:700;text-transform:uppercase;
  letter-spacing:.07em;margin-bottom:5px;
  color:var(--vscode-descriptionForeground,#888);
}
.transcript-entry.user      .role{color:#7cddff}
.transcript-entry.assistant .role{color:#a07bff}
.transcript-entry p{font-size:12.5px;line-height:1.55;white-space:pre-wrap;word-break:break-word;margin:0}
.session-action-row{flex-wrap:wrap;gap:6px}
.chat-section{display:flex;flex-direction:column}
.chat-messages{
  height:380px;
  overflow-y:auto;
  padding:12px;
  display:flex;
  flex-direction:column;
  gap:10px;
}
.chat-bubble{
  display:flex;
  flex-direction:column;
  gap:4px;
  max-width:88%;
}
.chat-bubble.user{align-self:flex-end;align-items:flex-end}
.chat-bubble.assistant{align-self:flex-start;align-items:flex-start}
.chat-bubble-meta{
  display:flex;align-items:center;gap:6px;
  font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.07em;
  color:var(--vscode-descriptionForeground,#888);
}
.chat-bubble.user     .chat-bubble-meta{color:#7cddff}
.chat-bubble.assistant .chat-bubble-meta{color:#a07bff}
.chat-bubble-body{
  padding:9px 12px;
  border-radius:12px;
  font-size:12.5px;line-height:1.6;
  white-space:pre-wrap;word-break:break-word;
}
.chat-bubble.user      .chat-bubble-body{
  background:rgba(124,221,255,.14);
  border-radius:12px 12px 4px 12px;
}
.chat-bubble.assistant .chat-bubble-body{
  background:rgba(160,123,255,.12);
  border-radius:12px 12px 12px 4px;
}
.chat-bubble.streaming .chat-bubble-body::after{
  content:'●';display:inline-block;margin-left:5px;font-size:9px;
  color:var(--vscode-descriptionForeground,#888);
  animation:blink 1.1s ease-in-out infinite;
}
.chat-input-row{
  display:flex;align-items:flex-end;gap:6px;
  padding:8px 10px 10px;
  border-top:1px solid var(--vscode-panel-border,rgba(255,255,255,.08));
}
.chat-textarea{
  flex:1;min-width:0;
  resize:none;overflow-y:auto;
  max-height:96px;
  border:1px solid rgba(255,255,255,.1);
  border-radius:8px;
  padding:7px 10px;
  background:rgba(255,255,255,.04);
  color:var(--vscode-foreground,#cdd9f0);
  font:inherit;font-size:12.5px;line-height:1.45;
  transition:border-color .12s;
}
.chat-textarea:focus{
  outline:none;
  border-color:rgba(124,221,255,.45);
  box-shadow:0 0 0 1px rgba(124,221,255,.14);
}
.chat-textarea:disabled{opacity:.35;cursor:not-allowed}
.chat-textarea::placeholder{color:var(--vscode-descriptionForeground,#888)}
.chat-send-btn{
  flex-shrink:0;
  display:flex;align-items:center;justify-content:center;
  width:32px;height:32px;
  border:0;border-radius:8px;
  background:#7cddff;color:#07101d;
  cursor:pointer;transition:opacity .12s,background .12s;
}
.chat-send-btn:hover:not(:disabled){opacity:.88}
.chat-send-btn:disabled{opacity:.3;cursor:not-allowed;background:rgba(255,255,255,.1);color:var(--vscode-foreground,#cdd9f0)}
</style>`;
}

// ── Utilities ─────────────────────────────────────────────────────────────────

function jsonForScript(value: unknown): string {
  return JSON.stringify(value ?? null)
    .replace(/<\/script>/gi, '<\\/script>')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function nid(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let s = '';
  for (let i = 0; i < 32; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}
