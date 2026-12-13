import { normalise } from './text.ts';

// Phrases that suggest someone may be thinking about suicide or self-harm.
// Matched against normalised text: lowercase, no apostrophes or punctuation.
//
// This deliberately over-matches. Showing hotlines to someone who did not need
// them is harmless; missing someone who did is not. It is a keyword check, not
// a clinical assessment, and it only understands English. The AI is also asked to
// flag what this misses, but this check never depends on the AI being available.
const CRISIS_PATTERNS: RegExp[] = [
  /\bsuicid(e|al)\b/,
  /\b(kill|killing|hang|hanging|shoot|shooting|drown|drowning) (myself|my self)\b/,
  /\b(hurt|hurting|harm|harming|cut|cutting|burn|burning|starve|starving) (myself|my self)\b/,
  /\bself ?harm(ing|ed)?\b/,
  /\b(end|ending|take|taking) my (own )?life\b/,
  /\bend(ing)? it all\b/,
  /\bwant (it|this|everything) (all )?to (end|be over)\b/,
  /\b(want|wanted|wanting|ready|going|need|like|rather|hope|wish i could|thinking (of|about)|think about) (to )?(die|dying)\b/,
  /\b(wanna|gonna) die\b/,
  /\bthinking (of|about) (my own )?death\b/,
  /\b(wish|wished) (i|id) (was|were|am|had)? ?(dead|never been born|never born|not been born|not alive|died)\b/,
  /\bwish i (wasnt|werent|hadnt been) (alive|born|here)\b/,
  /\bwant to be dead\b/,
  /\bbetter off (dead|without me|if i)\b/,
  /\b(dont|do not|didnt|no longer|not) want to (live|exist|wake up|be alive|be here|go on)\b/,
  /\bdont wanna (live|exist|wake up|be alive|be here|go on)\b/,
  /\b(want|wanna) (to )?disappear\b/,
  /\b(cant|cannot|can not) (go on|keep going|live like this|live any ?more)\b/,
  /\b(no|any) (reason|point) (to|in|for) (live|living|go on|going on|being alive|keep going)\b/,
  /\bwhats the point (of|in) (life|living|being alive|going on)\b/,
  /\bnothing (left )?to live for\b/,
  /\b(life|living) (is not|isnt|is nt|not) worth (it|living)\b/,
  /\bnot worth living\b/,
  /\b(tired|sick) of (living|being alive|life)\b/,
  /\b(overdose|overdosing|od on)\b/,
  /\b(kms|unalive)\b/,
  /\b(jump|jumping) (off|from) (a|the) (bridge|building|roof|balcony)\b/,
];

export function detectCrisis(message: string): boolean {
  const text = normalise(message);
  return CRISIS_PATTERNS.some(pattern => pattern.test(text));
}

// Shown with the hotlines. Fixed text, so it never depends on the AI.
export const CRISIS_REPLY =
  "I'm really glad you told me. It sounds like you may be in a lot of pain right now, and you deserve support from a real person. I'm an automated companion, so I can't give you the help you need in a crisis, but the people below can, and they want to hear from you.\n\nIf you are in immediate danger, please call your local emergency number now. If you can, move away from anything you could use to hurt yourself and stay near someone you trust.";
