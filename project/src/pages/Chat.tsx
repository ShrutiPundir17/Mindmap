import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../contexts/AppContext';
import CareNotice from '../components/CareNotice';
import DeleteButton from '../components/DeleteButton';
import CrisisHotlines from '../components/CrisisHotlines';
import { generateReply } from '../lib/chatReply';
import { LIMITS, type ChatMessage as Message } from '../lib/types';
import { isToday } from 'date-fns';
import { Send, Bot, User, Lightbulb, Heart, Smile } from 'lucide-react';

const greeting =
  "Hello! I'm your MindMate companion. I'm automated, and my replies are prepared in advance. How are you feeling today?";

export default function Chat() {
  const { state, addChatMessages, clearChat } = useApp();
  const [openedAt] = useState(() => new Date());
  const [pendingMessage, setPendingMessage] = useState<Message | null>(null);
  const isTyping = pendingMessage !== null;

  const messages: Message[] = [
    {
      id: 'greeting',
      type: 'ai',
      content: greeting,
      timestamp: state.chatHistory[0]?.timestamp ?? openedAt,
    },
    ...state.chatHistory,
    ...(pendingMessage ? [pendingMessage] : []),
  ];
  const [inputMessage, setInputMessage] = useState('');
  const boxRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Goes to the start of the newest message. In a crisis it goes on far enough
  // that the first hotline is in view, however small the screen.
  useEffect(() => {
    const box = boxRef.current!;
    const { top, bottom } = box.getBoundingClientRect();
    const newest = listRef.current!.lastElementChild!;
    const hotline = newest.querySelector('[role="region"] a');
    const toStart = newest.getBoundingClientRect().top - top - 16;
    const toHotline = hotline ? hotline.getBoundingClientRect().bottom - bottom + 16 : toStart;
    box.scrollTop += Math.max(toStart, toHotline);
  }, [state.chatHistory.length, pendingMessage]);

  const handleSendMessage = () => {
    if (!inputMessage.trim() || isTyping) return;

    const userMessage: Message = {
      id: crypto.randomUUID(),
      type: 'user',
      content: inputMessage,
      timestamp: new Date(),
    };
    const reply = generateReply(inputMessage);

    const sendReply = () => {
      void addChatMessages([
        userMessage,
        {
          id: crypto.randomUUID(),
          type: 'ai',
          content: reply.content,
          // Always after the message it answers, so saved chats keep their order.
          timestamp: new Date(Math.max(Date.now(), userMessage.timestamp.getTime() + 1)),
          isCrisis: reply.isCrisis,
        },
      ]);
      setPendingMessage(null);
    };

    setInputMessage('');
    if (reply.isCrisis) {
      // Show hotlines straight away rather than pretending to type, and put
      // the on-screen keyboard away so that it does not cover them.
      if (window.matchMedia?.('(pointer: coarse)').matches) inputRef.current?.blur();
      sendReply();
      return;
    }
    setPendingMessage(userMessage);
    setTimeout(sendReply, 1500 + Math.random() * 1000);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const quickPrompts = [
    { text: "I'm feeling anxious", icon: Heart },
    { text: "I need motivation", icon: Lightbulb },
    { text: "I'm having a good day", icon: Smile },
  ];

  return (
    <div className="animate-fade-in full-height">
      {/* Header */}
      <div className="panel-section chat-header" style={{
        borderBottom: '1px solid var(--neutral-200)',
        background: 'white',
        borderRadius: 'var(--radius-xl) var(--radius-xl) 0 0',
        boxShadow: 'var(--shadow-sm)',
      }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-2)' }}>
          <h1 style={{ 
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-3)',
            margin: 0,
            fontSize: 'var(--font-size-2xl)',
            color: 'var(--primary-600)',
          }}>
            <Bot size={32} aria-hidden="true" />
            Companion Chat
          </h1>
          {state.chatHistory.length > 0 && !isTyping && (
            <DeleteButton
              label="Clear chat"
              question="Delete every message in this chat? This can't be undone."
              onDelete={clearChat}
            >
              <span className="wide-only">Clear chat</span>
            </DeleteButton>
          )}
        </div>
        <p style={{ 
          margin: 'var(--space-2) 0 0 0',
          color: 'var(--neutral-600)',
        }}>
          Share your thoughts and feelings in a safe, judgment-free space
        </p>
      </div>

      {/* Quick Prompts */}
      <div className="chat-prompts">
        <div>
          {quickPrompts.map((prompt, index) => {
            const Icon = prompt.icon;
            return (
              <button
                key={index}
                className="btn btn-sm btn-secondary"
                onClick={() => setInputMessage(prompt.text)}
                style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}
              >
                <Icon size={16} />
                {prompt.text}
              </button>
            );
          })}
        </div>
      </div>

      {/* Messages */}
      <div ref={boxRef} role="log" aria-label="Conversation" tabIndex={0} className="panel-section" style={{
        flex: 1,
        overflowY: 'auto',
        background: 'linear-gradient(135deg, var(--primary-50) 0%, var(--secondary-50) 100%)',
      }}>
        <div ref={listRef} style={{ maxWidth: '800px', margin: '0 auto' }}>
          {messages.map((message) => (
            <div
              key={message.id}
              style={{
                display: 'flex',
                justifyContent: message.type === 'user' ? 'flex-end' : 'flex-start',
                marginBottom: 'var(--space-4)',
                animation: 'slideIn 0.3s ease-out',
              }}
            >
              <div className="chat-message" style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 'var(--space-3)',
                flexDirection: message.type === 'user' ? 'row-reverse' : 'row',
              }}>
                {/* Avatar */}
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  background: message.type === 'user' 
                    ? 'var(--gradient-primary)' 
                    : 'var(--gradient-secondary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}>
                  {message.type === 'user' ? (
                    <User size={20} color="white" />
                  ) : (
                    <Bot size={20} color="white" />
                  )}
                </div>

                {/* Message Bubble */}
                <div style={{
                  background: message.type === 'user' 
                    ? 'var(--primary-700)' 
                    : 'white',
                  color: message.type === 'user' ? 'white' : 'var(--neutral-800)',
                  padding: 'var(--space-4) var(--space-5)',
                  borderRadius: message.type === 'user'
                    ? 'var(--radius-xl) var(--radius-xl) var(--radius-md) var(--radius-xl)'
                    : 'var(--radius-xl) var(--radius-xl) var(--radius-xl) var(--radius-md)',
                  boxShadow: 'var(--shadow-md)',
                  border: message.type === 'user' ? 'none' : '1px solid var(--neutral-200)',
                }}>
                  <p style={{ 
                    margin: 0, 
                    lineHeight: 1.5,
                    whiteSpace: 'pre-wrap',
                  }}>
                    {message.content}
                  </p>
                  {message.isCrisis && <CrisisHotlines />}
                  <div style={{
                    fontSize: 'var(--font-size-xs)',
                    opacity: 0.85,
                    marginTop: 'var(--space-2)',
                  }}>
                    {message.timestamp.toLocaleString([], { 
                      ...(isToday(message.timestamp) ? {} : { month: 'short', day: 'numeric' }),
                      hour: '2-digit', 
                      minute: '2-digit' 
                    })}
                  </div>
                </div>
              </div>
            </div>
          ))}

          {/* Typing Indicator */}
          {isTyping && (
            <div style={{
              display: 'flex',
              justifyContent: 'flex-start',
              marginBottom: 'var(--space-4)',
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 'var(--space-3)',
              }}>
                <div style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  background: 'var(--gradient-secondary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  <Bot size={20} color="white" />
                </div>
                <div style={{
                  background: 'white',
                  padding: 'var(--space-4) var(--space-5)',
                  borderRadius: 'var(--radius-xl) var(--radius-xl) var(--radius-xl) var(--radius-md)',
                  boxShadow: 'var(--shadow-md)',
                  border: '1px solid var(--neutral-200)',
                }}>
                  <div style={{ display: 'flex', gap: 'var(--space-1)' }}>
                    {[0, 1, 2].map(i => (
                      <div
                        key={i}
                        style={{
                          width: '8px',
                          height: '8px',
                          borderRadius: '50%',
                          background: 'var(--primary-400)',
                          animation: `pulse 1.4s ease-in-out ${i * 0.2}s infinite`,
                        }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Input */}
      <div className="panel-section" style={{
        borderTop: '1px solid var(--neutral-200)',
        background: 'white',
      }}>
        <div style={{ maxWidth: '800px', margin: '0 auto' }}>
          <div style={{ 
            display: 'flex', 
            gap: 'var(--space-3)',
            alignItems: 'flex-end',
          }}>
            <div style={{ flex: 1 }}>
              <textarea
                ref={inputRef}
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                maxLength={LIMITS.chatMessage}
                aria-label="Your message"
                placeholder="Share what's on your mind..."
                className="input"
                style={{
                  minHeight: '60px',
                  maxHeight: '120px',
                  resize: 'vertical',
                  paddingTop: 'var(--space-4)',
                }}
                disabled={isTyping}
              />
            </div>
            <button
              onClick={handleSendMessage}
              aria-label="Send"
              disabled={!inputMessage.trim() || isTyping}
              className="btn btn-primary"
              style={{
                padding: 'var(--space-4)',
                height: '60px',
                opacity: (!inputMessage.trim() || isTyping) ? 0.5 : 1,
              }}
            >
              <Send size={20} />
            </button>
          </div>
          <div style={{ marginTop: 'var(--space-2)' }}><CareNotice /></div>
        </div>
      </div>

      <style>
        {`
          @keyframes pulse {
            0%, 70%, 100% {
              transform: scale(1);
              opacity: 0.5;
            }
            35% {
              transform: scale(1.3);
              opacity: 1;
            }
          }
        `}
      </style>
    </div>
  );
}