import type { ModelConfig, SelectedCodeContext, SessionState } from './types';

export type AgoraBackendConfig = {
  appId: string;
  appCertificate: string;
  agentUid: string;
  geofence: string;
  customerId?: string;
  customerSecret?: string;
};

export type StartSessionResult = {
  session: SessionState;
  prompt: string;
};

const SESSION_TTL_SECONDS = 3600;
/** Numeric UID reserved for the in-panel browser client. */
const CLIENT_UID = 1;

function defaultModelConfig(): ModelConfig {
  return {
    mode: 'cascading',
    avatarEnabled: false,
    stt: {
      provider: 'deepgram',
      fields: {
        model: 'nova-3',
        language: 'en',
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
      },
    },
  };
}

function isManagedDefaultStack(cfg: ModelConfig): boolean {
  return cfg.mode === 'cascading'
    && !cfg.avatarEnabled
    && cfg.stt?.provider === 'deepgram'
    && cfg.llm?.provider === 'openai'
    && cfg.tts?.provider === 'minimax';
}

function field(
  selection: { fields?: Record<string, string> } | undefined,
  key: string,
  fallback = '',
): string {
  const value = selection?.fields?.[key];
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
}

function numberField(
  selection: { fields?: Record<string, string> } | undefined,
  key: string,
  fallback?: number,
): number | undefined {
  const value = field(selection, key, '');
  if (!value) return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function booleanField(
  selection: { fields?: Record<string, string> } | undefined,
  key: string,
  fallback = false,
): boolean {
  const value = field(selection, key, '');
  if (!value) return fallback;
  return ['1', 'true', 'yes', 'on'].includes(value.toLowerCase());
}

export class AgoraBackendClient {
  private activeAgentId: string | null = null;
  private activeAgoraClient: any = null;
  private activeAgentSession: any = null;

  constructor(private readonly config: AgoraBackendConfig) {}

  async startSession(
    prompt: string,
    context: SelectedCodeContext,
    modelConfig?: ModelConfig,
    chatMode = false,
  ): Promise<StartSessionResult> {
    this.assertConfig();

    // Use agora-agents SDK (same as the reference Next.js app) so token generation,
    // auth headers, and request format are handled exactly the way Agora expects.
    const agora = require('agora-agents') as typeof import('agora-agents');
    const {
      AgoraClient,
      Agent,
      Area,
      DeepgramSTT,
      MiniMaxTTS,
      OpenAI,
      ExpiresIn,
    } = agora;

    const areaMap: Record<string, typeof Area.US | typeof Area.EU | typeof Area.AP | typeof Area.CN> = {
      us: Area.US,
      eu: Area.EU,
      ap: Area.AP,
      cn: Area.CN,
    };
    const area = areaMap[this.config.geofence.toLowerCase()] ?? Area.US;

    // Validate credential format before making any network call.
    if (!/^[0-9a-f]{32}$/i.test(this.config.appId)) {
      throw new Error(
        `Agora AppID looks wrong (got "${this.config.appId.slice(0, 8)}…", expected 32 hex chars). ` +
        'Check VS Code Settings → Agora Mentor: App Id.',
      );
    }
    if (!/^[0-9a-f]{32}$/i.test(this.config.appCertificate)) {
      throw new Error(
        'Agora AppCertificate looks wrong (expected 32 hex chars). ' +
        'Run Agora Mentor: Configure Credentials.',
      );
    }

    // Auth: prefer Basic Auth (Customer ID/Secret) if configured, otherwise fall
    // back to app-credentials (appId + appCertificate → token).
    const useBasicAuth = !!(this.config.customerId && this.config.customerSecret);
    const client = useBasicAuth
      ? new AgoraClient({
          area,
          appId: this.config.appId,
          appCertificate: this.config.appCertificate,
          customerId: this.config.customerId!,
          customerSecret: this.config.customerSecret!,
        })
      : new AgoraClient({
          area,
          appId: this.config.appId,
          appCertificate: this.config.appCertificate,
        });

    this.activeAgoraClient = client;

    const channel = this.buildChannelName();

    const cfg = modelConfig ?? defaultModelConfig();
    // Match the providers enabled by the UI; reject forged webview selections.
    if (cfg.avatarEnabled || (cfg.mode === 'realtime'
      ? cfg.mllm?.provider !== 'openai-realtime'
      : cfg.mode !== 'cascading' || cfg.stt?.provider !== 'deepgram'
        || cfg.llm?.provider !== 'openai' || cfg.tts?.provider !== 'minimax')) {
      throw new Error('This provider is not available. Select an enabled provider.');
    }

    let agent = new Agent({
      client,
      instructions: prompt,
      greeting: `Hi! I'm your Agora Mentor. Let's look at ${context.fileName}.`,
      failureMessage: 'Please wait a moment.',
      maxHistory: 15,
      advancedFeatures: { enable_rtm: true },
      parameters: {
        audio_scenario: 'chorus',
        data_channel: 'rtm',
        enable_error_message: true,
        enable_metrics: true,
      },
    });

    if (cfg.mode === 'realtime') {
      agent = agent.withMllm(buildMllm(agora, cfg.mllm));
    } else if (isManagedDefaultStack(cfg)) {
      agent = agent
        .withStt(new DeepgramSTT({ model: 'nova-3', language: 'en' }))
        .withLlm(new OpenAI({
          model: 'gpt-4o-mini',
          params: { max_tokens: 1024, temperature: 0.7, top_p: 0.95 },
        }))
        .withTts(new MiniMaxTTS({
          model: 'speech_2_6_turbo',
          voiceId: 'English_captivating_female1',
        }));
    } else {
      agent = agent
        .withStt(buildStt(agora, cfg.stt))
        .withLlm(buildLlm(agora, cfg.llm))
        .withTts(buildTts(agora, cfg.tts));

    }

    // agora-agents v2.4 binds the client on Agent and createSession only takes session options.
    const session = agent.createSession({
      channel,
      agentUid: this.config.agentUid,
      remoteUids: [String(CLIENT_UID)],
      // 0 = no idle auto-stop; needed for chat mode where there is no RTC audio.
      idleTimeout: chatMode ? 0 : 30,
      expiresIn: ExpiresIn.seconds(SESSION_TTL_SECONDS),
      debug: false,
    });

    const agentId = await session.start();
    this.activeAgentId = agentId;
    this.activeAgentSession = session;

    // Generate client-side tokens for the webview using agora-token directly.
    // RtcTokenBuilder (AccessToken2) → tokenExpire is a duration in seconds.
    // RtmTokenBuilder (AccessToken v1) → privilegeExpiredTs is an absolute Unix timestamp.
    const { RtcTokenBuilder, RtcRole, RtmTokenBuilder } = require('agora-token') as typeof import('agora-token');

    const clientToken = RtcTokenBuilder.buildTokenWithRtm(
      this.config.appId,
      this.config.appCertificate,
      channel,
      String(CLIENT_UID),
      RtcRole.PUBLISHER,
      SESSION_TTL_SECONDS,       // duration
      SESSION_TTL_SECONDS,
    );

    let rtmToken: string | undefined;
    try {
      rtmToken = RtmTokenBuilder.buildToken(
        this.config.appId,
        this.config.appCertificate,
        String(CLIENT_UID),
        Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,  // absolute timestamp
      );
    } catch (_) {
      // optional; transcript falls back to stream-message events
    }

    return {
      prompt,
      session: {
        status: 'live',
        channel,
        agentId,
        agentUid: this.config.agentUid,
        message: 'Session live — speak into your microphone to talk to the AI Mentor.',
        appId: this.config.appId,
        clientToken,
        clientUid: CLIENT_UID,
        rtmToken,
      },
    };
  }

  async stopSession(agentId?: string) {
    const targetAgentId = agentId ?? this.activeAgentId;
    if (!targetAgentId) {
      return { status: 'idle' as const, message: 'No running session to stop.' };
    }
    // Use the original authenticated client/session. Failed stops remain retryable.
    if (this.activeAgentSession) await this.activeAgentSession.stop();
    else if (this.activeAgoraClient) await this.activeAgoraClient.stopAgent(targetAgentId);
    this.activeAgentId = null;
    this.activeAgoraClient = null;
    this.activeAgentSession = null;
    return { status: 'idle' as const, message: 'No session running.' };
  }

  async sendChatMessage(text: string): Promise<void> {
    if (!this.activeAgentSession) {
      throw new Error('No active session — start a session first.');
    }
    // session.think() injects the text as user input into the LLM pipeline and
    // handles ConvoAI token generation internally, avoiding auth errors.
    // The agent responds via RTM (assistant.transcription events).
    await this.activeAgentSession.think(text, {
      on_listening_action: 'inject',
      on_thinking_action:  'interrupt',
      on_speaking_action:  'ignore',
      interruptable: true,
    });
  }

  private buildChannelName() {
    return `mentor-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }

  private assertConfig() {
    if (!this.config.appId || !this.config.appCertificate) {
      throw new Error('Set App ID in settings and run Agora Mentor: Configure Credentials first.');
    }
    if (!this.config.agentUid) {
      throw new Error('Set a valid agentUid in the extension settings first.');
    }
  }
}

function buildStt(vendors: typeof import('agora-agents'), selection: ModelConfig['stt']): any {
  return new vendors.DeepgramSTT({
    apiKey: field(selection, 'apiKey') || undefined,
    model: field(selection, 'model', 'nova-3'),
    language: field(selection, 'language', 'en'),
    smartFormat: booleanField(selection, 'smartFormat', true),
    punctuation: booleanField(selection, 'punctuation', true),
  } as any);
}

function buildLlm(vendors: typeof import('agora-agents'), selection: ModelConfig['llm']): any {
  return new vendors.OpenAI({
    apiKey: field(selection, 'apiKey') || undefined,
    model: field(selection, 'model', 'gpt-4o-mini'),
    params: {
      max_tokens: numberField(selection, 'maxTokens', 1024),
      temperature: numberField(selection, 'temperature', 0.7),
      top_p: numberField(selection, 'topP', 0.95),
    },
  } as any);
}

function buildTts(vendors: typeof import('agora-agents'), selection: ModelConfig['tts']): any {
  return new vendors.MiniMaxTTS({
    key: field(selection, 'key') || undefined,
    groupId: field(selection, 'groupId', 'default'),
    model: field(selection, 'model', 'speech_2_6_turbo'),
    voiceId: field(selection, 'voiceId', 'English_captivating_female1'),
    url: field(selection, 'url', 'wss://api.uw.minimax.io/ws/v1/t2a_v2'),
  } as any);
}

function buildMllm(vendors: typeof import('agora-agents'), selection: ModelConfig['mllm']): any {
  return new vendors.OpenAIRealtime({
    apiKey: field(selection, 'apiKey'),
    model: field(selection, 'model', 'gpt-4o-realtime-preview'),
  });
}
