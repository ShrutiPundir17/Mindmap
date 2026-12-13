import { describe, expect, it } from 'vitest';
import { generateReply } from './chatReply';
import { detectCrisis } from './crisis';

describe('detectCrisis', () => {
  it.each([
    'I want to die',
    'i wanna die',
    'I WANT TO DIE!!!',
    "I don't want to live anymore",
    'I don’t want to be here anymore', // curly apostrophe, as typed on phones
    'dont want to wake up tomorrow',
    "I'm thinking about suicide",
    'feeling suicidal tonight',
    'I might kill myself',
    'I keep thinking about killing myself',
    'I want to end my life',
    'I just want to end it all',
    'I want it all to end',
    "I've been cutting myself again",
    'I want to hurt myself',
    'struggling with self-harm',
    'I self harmed last night',
    'everyone would be better off without me',
    "I'd be better off dead",
    'I wish I was dead',
    'I wish I was never born',
    "there's no reason to live",
    "what's the point of living",
    'I have nothing left to live for',
    "life isn't worth living",
    "I can't go on",
    "I can't keep going like this",
    "I'm so tired of living",
    'thinking of taking an overdose',
    'kms',
    'I had a great day but I want to die',
    "I'm happy I finally decided to end my life",
  ])('flags: %s', message => {
    expect(detectCrisis(message)).toBe(true);
    expect(generateReply(message).isCrisis).toBe(true);
  });

  it.each([
    "I'm feeling anxious",
    "I'm having a good day",
    'I need motivation',
    'this homework is killing me',
    'I was dying of laughter',
    'the deadline is tomorrow and I am stressed',
    "I can't sleep",
    'my dog died last week',
    'I want to live by the sea',
    'I need to cut my hair',
    '',
  ])('does not flag: %s', message => {
    expect(detectCrisis(message)).toBe(false);
  });
});

describe('generateReply', () => {
  it.each([
    ["I'm not feeling good", 'these feelings are valid'],
    ["I don't feel very good", 'these feelings are valid'],
    ["I'm not okay", 'these feelings are valid'],
    ["I'm unhappy", 'these feelings are valid'],
    ['feeling really down', 'these feelings are valid'],
    ['good job today, but I feel anxious', 'Anxiety can feel overwhelming'],
    ["I'm not sad, just stressed", 'Anxiety can feel overwhelming'],
    ["I can't sleep", 'Feeling tired'],
    ['I feel so alone', 'Loneliness is one of the most'],
    ["I'm having a good day", 'glad to hear'],
    ["I'm not sad anymore, I feel great", 'glad to hear'],
  ])('%s -> %s', (message, expected) => {
    expect(generateReply(message).content).toContain(expected);
  });

  it('does not read "down" as a feeling in other phrases', () => {
    expect(generateReply('I sat down to write').content).not.toContain('these feelings are valid');
  });
});
