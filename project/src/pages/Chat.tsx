import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../contexts/AppContext';
import CrisisHotlines from '../components/CrisisHotlines';
import { generateReply } from '../lib/chatReply';
import { LIMITS, type ChatMessage as Message } from '../lib/types';
import { isToday } from 'date-fns';
import { Send, Bot, User, Lightbulb, Heart, Smile } from 'lucide-react';

const greeting =
  "Hello! I'm your AI companion. I'm here to listen and support you. How are you feeling today?";

export default function Chat() {
  const { state, addChatMessages } = useApp();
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
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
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
      // Show hotlines straight away rather than pretending to type.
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
    <div className="animate-fade-in" style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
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
      <div style={{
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
          
          <div ref={messagesEndRef} />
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
                disabled={isTyping}
              />
            </div>
            <button
              onClick={handleSendMessage}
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