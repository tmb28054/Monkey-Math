import { Rng } from '../engine/types';

export const PRAISE: readonly string[] = [
  "Good job! You're doing great!",
  "Yes! You're doing great!",
  'Great work! The monkeys are cheering!',
  "You got it! You're a math star!",
  'Banana-tastic! Good job!',
  "Wow, you're doing great!",
  'Nice thinking! Keep going!',
  'Super! Good job!',
  "That's right! You're doing great!",
  "Hooray! You're so smart!",
  'Awesome! Good job, monkey!',
  "Yes! You're on a roll!",
  'Way to go! The bananas are dancing!',
  "Fantastic! You're a super learner!",
  'Correct! The monkeys are so proud of you!',
  'Brilliant! Keep it up!',
  'You nailed it!',
  'Excellent work! Give yourself a high five!',
  "Woo-hoo! You're amazing at this!",
  "Right on! You're getting stronger every day!",
  'Perfect! That was some great thinking!',
  "Yay! You're a math monkey!",
  "Terrific! You're climbing higher and higher!",
  'Spot on! Nice work!',
  'Hip hip hooray! You got it!',
  'Outstanding! The jungle is cheering for you!',
  "Great job! You're really good at this!",
  'Yes, yes, yes! Well done!',
  'Wonderful! Your brain is working hard!',
  'Bravo! That was awesome!',
  "Cool! You're unstoppable!",
  'Go bananas! You did it!',
];

export const ENCOURAGE: readonly string[] = [
  "That's okay! Let's learn it together.",
  "Nice try! Let's see how it works.",
  "Good try! Watch the monkey show you.",
  "No problem! Let's figure it out.",
];

/** Pick a line at random, never the same one twice in a row. */
export function pickLine(lines: readonly string[], rng: Rng, last?: string): string {
  const options = lines.filter((l) => l !== last);
  const pool = options.length > 0 ? options : lines;
  return pool[Math.floor(rng.next() * pool.length)] as string;
}
