import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../contexts/AppContext';
import { useAuth } from '../contexts/AuthContext';
import CrisisHotlines from '../components/CrisisHotlines';
import { LIMITS, type ChatMessage as Message } from '../lib/types';
import { isToday } from 'date-fns';
import { Send, Bot, User, Lightbulb, Heart, Smile } from 'lucide-react';

const greeting =
  "Hello! I'm your AI companion. I'm here to listen and support you. How are you feeling today?";

export default function Chat() {
  const { state, chat, setError } = useApp();
  const { state: authState, updateProfile } = useAuth();
  const { reply, failure, sendMessage, retryReply } = chat;
  const [openedAt] = useState(() => new Date());
  const [inputMessage, setInputMessage] = useState('');
  const messagesRef = useRef<HTMLDivElement>(null);
  // The three dots, until there is something to read.
  const isTyping = reply !== null && !reply.content && !reply.isCrisis;

  const messages: Message[] = [
    {
      id: 'greeting',
      type: 'ai',
      content: greeting,
      timestamp: state.chatHistory[0]?.timestamp ?? openedAt,
    },
    ...state.chatHistory,
    ...(reply && !isTyping ? [{ ...reply, id: 'arriving', type: 'ai' as const, timestamp: new Date() }] : []),
  ];

  useEffect(() => {
    const box = messagesRef.current;
    if (box) box.scrollTop = box.scrollHeight;
  }, [state.chatHistory.length, reply, failure]);

  const handleSendMessage = () => {
    if (!inputMessage.trim() || reply) return;
    void sendMessage(inputMessage);
    setInputMessage('');
  };

  const shareMoods = async (sharesMoodsWithAI: boolean) => {
    try {
      await updateProfile({ sharesMoodsWithAI });
    } catch {
      setError("That setting wasn't changed. Check your connection and try again.");
    }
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
    <div className="animate-fade-in" style={{ height: 'calc(100vh - 2 * var(--space-8))', minHeight: '480px', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{
        padding: 'var(--space-6)',
        borderBottom: '1px solid var(--neutral-200)',
        background: 'white',
        borderRadius: 'var(--radius-xl) var(--radius-xl) 0 0',
        boxShadow: 'var(--shadow-sm)',
      }}>
        <h1 style={{ 
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--space-3)',
          margin: 0,
          fontSize: 'var(--font-size-2xl)',
          color: 'var(--primary-600)',
        }}>
          <Bot size={32} />
          AI Companion Chat
        </h1>
        <p style={{ 
          margin: 'var(--space-2) 0 0 0',
          color: 'var(--neutral-600)',
        }}>
          Share your thoughts and feelings in a safe, judgment-free space
        </p>
        <p style={{
          margin: 'var(--space-2) 0 0 0',
          fontSize: 'var(--font-size-xs)',
          color: 'var(--neutral-600)',
        }}>
          Replies are written by AI, not a person, and can be wrong. To write them, your recent messages here are
          sent to Claude, an AI service made by Anthropic.
        </p>
        <label style={{
          display: 'flex',
          gap: 'var(--space-2)',
          marginTop: 'var(--space-2)',
          fontSize: 'var(--font-size-xs)',
          color: 'var(--neutral-600)',
        }}>
          <input
            type="checkbox"
            checked={authState.user!.sharesMoodsWithAI}
            onChange={(e) => void shareMoods(e.target.checked)}
          />
          Also share my mood check-ins from the last 2 weeks, so replies fit better. My mood notes are never sent.
        </label>
      </div>

      {/* Quick Prompts */}
      <div style={{
        padding: 'var(--space-4) var(--space-6)',
        background: 'var(--neutral-50)',
        borderBottom: '1px solid var(--neutral-200)',
      }}>
        <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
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
      <div ref={messagesRef} style={{
        flex: 1,
        overflowY: 'auto',
        padding: 'var(--space-6)',
        background: 'linear-gradient(135deg, var(--primary-50) 0%, var(--secondary-50) 100%)',
      }}>
        <div style={{ maxWidth: '800px', margin: '0 auto' }}>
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
              <div style={{
                maxWidth: '70%',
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
                    ? 'var(--primary-500)' 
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
                    opacity: 0.7,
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
          
          {failure && (
            <div role="alert" style={{
              padding: 'var(--space-4)',
              background: 'white',
              border: '1px solid var(--neutral-300)',
              borderRadius: 'var(--radius-lg)',
              color: 'var(--neutral-700)',
            }}>
              <p style={{ margin: '0 0 var(--space-3) 0' }}>
                {failure} If you need to talk to someone now, <Link to="/emergency">crisis support</Link> is always here.
              </p>
              <button className="btn btn-sm btn-secondary" onClick={() => void retryReply()}>Try again</button>
            </div>
          )}
        </div>
      </div>

      {/* Input */}
      <div style={{
        padding: 'var(--space-6)',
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
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                maxLength={LIMITS.chatMessage}
                placeholder="Share what's on your mind..."
                className="input"
                style={{
                  minHeight: '60px',
                  maxHeight: '120px',
                  resize: 'vertical',
                  paddingTop: 'var(--space-4)',
                }}
              />
            </div>
            <button
              onClick={handleSendMessage}
              aria-label="Send"
              disabled={!inputMessage.trim() || reply !== null}
              className="btn btn-primary"
              style={{
                padding: 'var(--space-4)',
                height: '60px',
                opacity: (!inputMessage.trim() || reply) ? 0.5 : 1,
              }}
            >
              <Send size={20} />
            </button>
          </div>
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