import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { Loader2, Mic, Send, Square, Trash2 } from 'lucide-react';

import { useVoiceMessage } from '@/modules/chat/hooks/useVoiceMessage';
import type { VoiceRecording } from '@/modules/chat/hooks/useVoiceMessage';
import { transcribeVoice } from '@/shared/api';
import type { VoiceInputState } from '@/shared/types';
import { cn } from '@/shared/utils';

type Props = {
  /** Dictation state and toggle, owned by the composer (no longer used by the button). */
  dictationState: VoiceInputState;
  onToggleDictation: () => void;
  /** Sends the recording with its transcript as the message text. */
  onSendVoice: (recording: File, transcript: string) => void;
  errorMsg?: string | null;
  onError: (message: string) => void;
};

type Phase = 'idle' | 'recording' | 'review' | 'sending';

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/**
 * CloudCLI live: rendered by chat's ChatComposer in place of the dictation
 * button. A tap starts recording at once, no holding: stop to listen back,
 * then send or delete. The voice message is transcribed on the server; the
 * transcript is what the agent reads, and the recording is attached so the
 * chat can play it.
 */
export default function VoiceMessageButton({ onSendVoice, errorMsg, onError }: Props) {
  const { t } = useTranslation('chat');
  const { recording, seconds, start, finish } = useVoiceMessage(onError);
  const [phase, setPhase] = useState<Phase>('idle');
  const [review, setReview] = useState<VoiceRecording | null>(null);

  useEffect(() => () => {
    if (review) URL.revokeObjectURL(review.url);
  }, [review]);

  const send = useCallback(async (voice: VoiceRecording) => {
    setPhase('sending');
    let transcript = '';
    try {
      const response = await transcribeVoice(voice.file, voice.file.name);
      if (response.ok) transcript = String((await response.json())?.text ?? '').trim();
    } catch {
      // Sent anyway: the recording is attached, the text says it was not transcribed.
    }
    onSendVoice(voice.file, transcript
      ? `🎤 ${transcript}`
      : `🎤 ${t('voiceMessage.untranscribed', { defaultValue: '(voice message, transcription not available)' })}`);
    setReview(null);
    setPhase('idle');
  }, [onSendVoice, t]);

  const startRecording = () => {
    if (phase !== 'idle') return;
    setPhase('recording');
    navigator.vibrate?.(10);
    void start().then((started) => {
      if (!started) setPhase('idle');
    });
  };

  const stopRecording = () => {
    void finish('keep').then((voice) => {
      if (voice) {
        setReview(voice);
        setPhase('review');
      } else {
        setPhase('idle');
      }
    });
  };

  const discard = () => {
    if (phase === 'recording') void finish('cancel');
    setReview(null);
    setPhase('idle');
  };

  // The bar over the composer while a voice message is recorded or reviewed.
  const bar = phase !== 'idle' && createPortal(
    <div className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-background/95 px-4 pb-[max(env(safe-area-inset-bottom),12px)] pt-3 shadow-2xl backdrop-blur">
      <div className="mx-auto flex max-w-3xl items-center gap-3">
        {phase === 'recording' && (
          <>
            <button type="button" onClick={discard} aria-label={t('voiceMessage.delete', { defaultValue: 'Delete' })} className="rounded-full p-2 text-muted-foreground hover:bg-accent hover:text-destructive">
              <Trash2 className="h-5 w-5" />
            </button>
            <span className="h-2.5 w-2.5 flex-shrink-0 animate-pulse rounded-full bg-red-500" aria-hidden />
            <span className="flex-1 font-mono text-sm tabular-nums text-foreground">{clock(seconds)}</span>
            <button type="button" onClick={stopRecording} aria-label={t('voiceMessage.stop', { defaultValue: 'Stop to listen back' })} className="rounded-full border border-border p-2 text-red-500 hover:bg-accent">
              <Square className="h-5 w-5" />
            </button>
          </>
        )}
        {(phase === 'review' || phase === 'sending') && review && (
          <>
            <button type="button" onClick={discard} disabled={phase === 'sending'} aria-label={t('voiceMessage.delete', { defaultValue: 'Delete' })} className="rounded-full p-2 text-muted-foreground hover:bg-accent hover:text-destructive disabled:opacity-50">
              <Trash2 className="h-5 w-5" />
            </button>
            <audio src={review.url} controls className="h-10 min-w-0 flex-1" />
            <button type="button" onClick={() => void send(review)} disabled={phase === 'sending'} aria-label={t('voiceMessage.send', { defaultValue: 'Send voice message' })} className="rounded-full bg-primary p-2.5 text-primary-foreground hover:brightness-110 disabled:opacity-60">
              {phase === 'sending' ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
            </button>
          </>
        )}
      </div>
    </div>,
    document.body,
  );

  return (
    <span className="relative inline-flex">
      {errorMsg && (
        <span className="absolute bottom-full left-1/2 mb-1 -translate-x-1/2 whitespace-nowrap rounded bg-red-600 px-2 py-1 text-xs text-white shadow-lg">
          {errorMsg}
        </span>
      )}
      <button
        type="button"
        onClick={startRecording}
        aria-label={t('voiceMessage.button', { defaultValue: 'Record a voice message' })}
        title={t('voiceMessage.button', { defaultValue: 'Record a voice message' })}
        className={cn(
          'inline-flex h-8 w-8 select-none items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground',
          recording && 'scale-125 bg-red-500/15 text-red-500',
        )}
      >
        <Mic className="h-4 w-4" />
      </button>
      {bar}
    </span>
  );
}
