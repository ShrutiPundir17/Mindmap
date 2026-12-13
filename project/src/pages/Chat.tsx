import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../contexts/AppContext';
import CareNotice from '../components/CareNotice';
import DeleteButton from '../components/DeleteButton';
import CrisisHotlines from '../components/CrisisHotlines';
import { generateReply } from '../lib/chatReply';
import { LIMITS, type ChatMessage as Message } from '../lib/types';
import { isToday } from 'date-fns';
import { Send } from 'lucide-react';
import Orb from '../components/Orb';

const quickPrompts = ["I'm feeling anxious", 'I need motivation', "I'm having a good day"];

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

  const isEmpty = messages.length === 1;

  return (
    <div className="full-height">
      <div className="panel-section chat-header">
        <Orb className={`chat-orb${isTyping ? ' is-thinking' : ''}`} score={isTyping ? 6 : 8} intensity={isTyping ? 9 : 3} />
        <div className="grow">
          <h1>Companion chat</h1>
          <p>Automated replies, to help you put things into words</p>
        </div>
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

      <div ref={boxRef} role="log" aria-label="Conversation" tabIndex={0} className="panel-section chat-log">
        <div ref={listRef}>
          {messages.map(({ id, type, content, isCrisis, timestamp }) => (
            <div key={id} className={`chat-row${type === 'user' ? ' is-mine' : ''}${isCrisis ? ' is-crisis' : ''}`}>
              <div className="bubble">
                <p>{content}</p>
                {isCrisis && <CrisisHotlines />}
                <time dateTime={timestamp.toISOString()}>
                  {timestamp.toLocaleString([], {
                    ...(isToday(timestamp) ? {} : { month: 'short', day: 'numeric' }),
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </time>
              </div>
            </div>
          ))}

          {isTyping && (
            <div className="chat-row" aria-label="Writing a reply" role="img">
              <div className="bubble typing"><span /><span /><span /></div>
            </div>
          )}
        </div>
        {isEmpty && (
          <div className="chat-prompts">
            {quickPrompts.map(prompt => (
              <button
                key={prompt}
                className="btn btn-secondary"
                onClick={() => {
                  setInputMessage(prompt);
                  inputRef.current?.focus();
                }}
              >
                {prompt}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="panel-section chat-input">
        <div>
          <div className="composer">
            <textarea
              ref={inputRef}
              value={inputMessage}
              onChange={e => setInputMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              maxLength={LIMITS.chatMessage}
              aria-label="Your message"
              placeholder="Share what's on your mind..."
              className="input"
              rows={1}
              disabled={isTyping}
            />
            <button
              onClick={handleSendMessage}
              aria-label="Send"
              disabled={!inputMessage.trim() || isTyping}
              className="btn btn-primary"
            >
              <Send size={20} aria-hidden="true" />
            </button>
          </div>
          <CareNotice />
        </div>
      </div>
    </div>
  );
}
