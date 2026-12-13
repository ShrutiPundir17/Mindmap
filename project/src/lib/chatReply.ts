import { detectCrisis } from './crisis';
import { normalise } from './text';

export interface ChatReply {
  content: string;
  isCrisis: boolean;
}

const CRISIS_REPLY =
  "I'm really glad you told me. It sounds like you may be in a lot of pain right now, and you deserve support from a real person. I'm an automated companion, so I can't give you the help you need in a crisis, but the people below can, and they want to hear from you.\n\nIf you are in immediate danger, please call your local emergency number now. If you can, move away from anything you could use to hurt yourself and stay near someone you trust.";

const REPLIES = {
  low: "I hear that things are hard right now, and I want you to know that these feelings are valid. It's okay to have difficult days. Sometimes talking about what's weighing on you can help. Would you like to share what's been on your mind lately?",
  anxious:
    "Anxiety can feel overwhelming, but you're not alone in this. Try taking a few deep breaths with me - in for 4 counts, hold for 4, out for 4. What's causing you the most stress right now? Sometimes breaking things down into smaller pieces can make them feel more manageable.",
  tired:
    "Feeling tired can really affect our mood and perspective. Are you getting enough rest? Sometimes our minds are as tired as our bodies. Have you tried any relaxation techniques before bed? I can suggest some if you'd like.",
  lonely:
    "Loneliness is one of the most difficult feelings to experience, but reaching out here shows your strength. You're taking a positive step by connecting. Remember, feeling lonely doesn't mean you're truly alone - there are people who care about you, even when it doesn't feel that way.",
  happy:
    "I'm so glad to hear you're feeling positive! It's wonderful when we can recognize and celebrate these good moments. What's been contributing to these happy feelings? Sharing joy can help us remember what brings us peace.",
};

const DEFAULT_REPLIES = [
  "Thank you for sharing that with me. Your feelings and experiences matter. Tell me more about what's been on your mind.",
  'I appreciate you opening up. It takes courage to talk about how we\'re feeling. What would be most helpful for you right now?',
  "I'm here to listen without judgment. Sometimes just expressing our thoughts can bring clarity. How has your day been treating you?",
  "Your wellbeing is important. I'm glad you're taking time to check in with yourself. What's one thing that brought you even a small moment of peace today?",
  "Every feeling you have is valid, and I'm honored you're sharing with me. What support do you feel you need most right now?",
];

const LOW = 'sad|depressed|depressing|unhappy|miserable|hopeless|awful|terrible|horrible|heartbroken|(?:feel|feeling|felt|im|been) (?:so |really |very |pretty |a bit )?(?:down|low|bad)';
const ANXIOUS = 'anxious|anxiety|worried|worrying|stress|stressed|stressful|panic|panicking|overwhelmed';
const TIRED = 'tired|exhausted|sleep|sleepy|insomnia|burnt out|burned out';
const LONELY = 'lonely|alone|isolated';
const HAPPY = 'happy|good|great|better|wonderful|amazing|excited|fantastic';

// Words that can sit between "not" and the feeling it negates: "not feeling very good".
const FILLER = '(?:(?:feel|feeling|feels|be|been|being|doing|going|having|have|had|a|an|any|so|that|very|really|too|all|exactly|even|it|this|as) )*';
const NEGATED_HAPPY = new RegExp(`\\b(?:not|never|no|dont|doesnt|didnt|isnt|arent|wasnt|havent|hasnt|cant|cannot|nothing|hardly) ${FILLER}(?:${HAPPY}|okay|ok|fine|well)\\b`);
const NEGATED_FEELING = new RegExp(`\\b(?:not|no longer|isnt|arent|wasnt|dont|doesnt|didnt) ${FILLER}(?:${LOW}|${ANXIOUS}|${TIRED}|${LONELY})\\b`, 'g');

const mentions = (text: string, words: string) => new RegExp(`\\b(?:${words})\\b`).test(text);

export function generateReply(message: string): ChatReply {
  // Always first: no other rule may hide a crisis message.
  if (detectCrisis(message)) return { content: CRISIS_REPLY, isCrisis: true };

  // Remove "not sad" and similar, so only feelings the user does have remain.
  const text = normalise(message).replace(NEGATED_FEELING, ' ');
  const reply = (content: string): ChatReply => ({ content, isCrisis: false });

  // Difficult feelings win over positive words: "good job, but I'm anxious".
  if (mentions(text, LOW)) return reply(REPLIES.low);
  if (mentions(text, ANXIOUS)) return reply(REPLIES.anxious);
  if (mentions(text, LONELY)) return reply(REPLIES.lonely);
  if (mentions(text, TIRED)) return reply(REPLIES.tired);
  if (NEGATED_HAPPY.test(text)) return reply(REPLIES.low);
  if (mentions(text, HAPPY)) return reply(REPLIES.happy);

  return reply(DEFAULT_REPLIES[Math.floor(Math.random() * DEFAULT_REPLIES.length)]);
}
