import React, { useEffect, useRef, useState } from 'react';
import { Headphones, Send, X } from 'lucide-react';
import { Study } from '../types/radiology';
import {
  ChatMessage,
  HELP_DESK_PROMPTS,
  generateHelpDeskReply,
} from '../utils/clinicalChatEngine';
import { isBackendConfigured, sendChatViaFastAPI } from '../services/apiClient';

interface ClinicalChatDrawerProps {
  study: Study | null;
  userName?: string;
  open: boolean;
  onClose: () => void;
}

export const ClinicalChatDrawer: React.FC<ClinicalChatDrawerProps> = ({
  study,
  userName,
  open,
  onClose,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMessages((prev) => {
      if (prev.length > 0) return prev;
      return [
        {
          id: 'helpdesk-welcome',
          role: 'assistant',
          supported: true,
          source: isBackendConfigured()
            ? 'MedVision AI Help Desk · Gemini Live'
            : 'MedVision AI Help Desk · Online',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          content: `Hello${userName ? ` ${userName}` : ''}! How can we help you today?\n\nAsk about AI, medical terminology, which doctor/specialist to consult, uploading X-rays, or using MedVision AI. (No medicines or prescriptions.)`,
        },
      ];
    });
  }, [userName]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  if (!open) return null;

  const sendQuestion = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: now,
    };

    const historyPayload = messages.slice(-10).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      let botMsg: ChatMessage;

      if (isBackendConfigured()) {
        try {
          const apiReply = await sendChatViaFastAPI({
            message: trimmed,
            mode: 'help_desk',
            report_id: study?.accession,
            history: historyPayload,
          });
          botMsg = {
            id: `a-${Date.now() + 1}`,
            role: 'assistant',
            content: apiReply.answer,
            supported: apiReply.supported,
            evidence: [],
            source: 'Gemini Help Desk',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          };
        } catch {
          const local = generateHelpDeskReply(study, trimmed, userName);
          botMsg = {
            id: `a-${Date.now() + 1}`,
            role: 'assistant',
            content: local.content,
            supported: true,
            evidence: [],
            source: `${local.source} (Fallback)`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          };
        }
      } else {
        const local = generateHelpDeskReply(study, trimmed, userName);
        botMsg = {
          id: `a-${Date.now() + 1}`,
          role: 'assistant',
          content: local.content,
          supported: true,
          evidence: [],
          source: local.source,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
      }

      setMessages((prev) => [...prev, botMsg]);
    } finally {
      setSending(false);
    }
  };

  return (
    <aside
      className="no-print"
      aria-label="MedVision AI Help Desk Chat"
      style={{
        position: 'fixed',
        top: 60,
        right: 0,
        bottom: 0,
        width: 'min(420px, 100vw)',
        background: 'var(--bg-surface)',
        borderLeft: '1px solid var(--border-strong)',
        boxShadow: '-12px 0 40px rgba(0,0,0,0.55)',
        zIndex: 80,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: '13px 16px',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          background: 'rgba(6, 182, 212, 0.06)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: 9,
              background: 'rgba(6, 182, 212, 0.16)',
              border: '1px solid rgba(34, 211, 238, 0.35)',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <Headphones size={17} color="#22d3ee" />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 600, fontSize: 14 }}>
              MedVision Help Desk
              <span
                title="Online"
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: '#10b981',
                  display: 'inline-block',
                  boxShadow: '0 0 8px rgba(16,185,129,0.75)',
                }}
              />
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 1 }}>
              AI, Medical Terms & Support (no medicines)
            </div>
          </div>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={onClose} title="Close Help Desk">
          <X size={16} />
        </button>
      </div>

      {/* Quick Prompts */}
      <div
        style={{
          padding: '9px 14px',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          flexWrap: 'wrap',
          gap: 6,
          background: 'rgba(7, 11, 18, 0.5)',
        }}
      >
        {HELP_DESK_PROMPTS.map((qp) => (
          <button
            key={qp}
            type="button"
            onClick={() => void sendQuestion(qp)}
            style={{
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-strong)',
              color: '#cbd5e1',
              borderRadius: 999,
              padding: '4px 10px',
              fontSize: 11,
              cursor: 'pointer',
              fontFamily: 'inherit',
            }}
          >
            {qp}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: 14,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        {messages.map((m) => (
          <div
            key={m.id}
            style={{
              alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
              maxWidth: '94%',
              background:
                m.role === 'user' ? 'rgba(6, 182, 212, 0.16)' : 'var(--bg-elevated)',
              border: `1px solid ${m.role === 'user' ? 'rgba(34,211,238,0.4)' : 'var(--border)'}`,
              borderRadius: 12,
              padding: '10px 12px',
              fontSize: 12.5,
              lineHeight: 1.5,
              whiteSpace: 'pre-wrap',
            }}
          >
            <div style={{ color: 'var(--text-primary)' }}>{m.content}</div>
            <div
              className="mono"
              style={{
                fontSize: 10,
                color: 'var(--text-muted)',
                marginTop: 6,
                display: 'flex',
                justifyContent: 'space-between',
                gap: 10,
              }}
            >
              <span>{m.role === 'assistant' ? m.source || 'Help Desk' : 'You'}</span>
              <span>{m.timestamp}</span>
            </div>
          </div>
        ))}
        <div ref={endRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendQuestion(input);
        }}
        style={{
          padding: 12,
          borderTop: '1px solid var(--border)',
          display: 'flex',
          gap: 8,
          background: 'var(--bg-root)',
        }}
      >
        <input
          className="input"
          placeholder="Ask Help Desk a question..."
          value={input}
          disabled={sending}
          onChange={(e) => setInput(e.target.value)}
        />
        <button
          type="submit"
          className="btn btn-primary btn-sm"
          disabled={sending}
          title="Send message"
        >
          <Send size={14} />
        </button>
      </form>
      <div
        style={{
          padding: '6px 12px 8px',
          fontSize: 10.5,
          color: 'var(--text-muted)',
          background: 'var(--bg-root)',
          display: 'flex',
          alignItems: 'center',
          gap: 6,
        }}
      >
        <Headphones size={11} />
        Help Desk · Medical, doctor & AI guidance (no medicines or prescriptions).
      </div>
    </aside>
  );
};
