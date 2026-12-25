import type { Word, Sentence } from "../lib/types"

export const temneWords: Word[] = [
  // Greetings & Expressions
  { id: "tem-1", source: "Hello", target: "Sɛkɛ", category: "Greetings & Expressions" },
  { id: "tem-2", source: "Good morning", target: "Ŋdirai", category: "Greetings & Expressions" },
  { id: "tem-3", source: "Good afternoon", target: "Ŋpiari", category: "Greetings & Expressions" },
  { id: "tem-4", source: "How are you?", target: "To pɛ mu-a?", category: "Greetings & Expressions" },
  { id: "tem-5", source: "I am fine", target: "Min yenki", category: "Greetings & Expressions" },
  { id: "tem-6", source: "Thank you", target: "Mʌmo", category: "Greetings & Expressions" },
  { id: "tem-7", source: "Please", target: "Mari", category: "Greetings & Expressions" },
  { id: "tem-8", source: "Excuse me", target: "Kʌbʌri mi", category: "Greetings & Expressions" },
  { id: "tem-9", source: "I am sorry", target: "I nɛmthɛnɛ", category: "Greetings & Expressions" },
  { id: "tem-10", source: "Goodbye", target: "Ɔwa", category: "Greetings & Expressions" },
  { id: "tem-11", source: "Yes / OK", target: "Iyo", category: "Greetings & Expressions" },
  { id: "tem-12", source: "Welcome", target: "Sɛnɛ", category: "Greetings & Expressions" },
  { id: "tem-13", source: "What is your name?", target: "Ŋes ʌmu-a?", category: "Greetings & Expressions" },
  { id: "tem-14", source: "My name is...", target: "Minɛ yi ...", category: "Greetings & Expressions" },
  { id: "tem-15", source: "Help me", target: "Mar mi", category: "Greetings & Expressions" },

  // Family & People
  { id: "tem-16", source: "Man", target: "Wanduni", category: "Family & People" },
  { id: "tem-17", source: "Woman", target: "Wunibom", category: "Family & People" },
  { id: "tem-18", source: "Boy", target: "Wath runi", category: "Family & People" },
  { id: "tem-19", source: "Girl", target: "Wath bɛra", category: "Family & People" },
  { id: "tem-20", source: "Child", target: "Ɔ wath", category: "Family & People" },
  { id: "tem-21", source: "Friend", target: "Ɔ yathki", category: "Family & People" },
  { id: "tem-22", source: "Neighbour", target: "Ɔwe sə fʌtʌnɛ-e", category: "Family & People" },
  { id: "tem-23", source: "Trader", target: "Ɔ tread", category: "Family & People" },

  // Body
  { id: "tem-24", source: "Ear", target: "Ŋ ləns", category: "Body" },
  { id: "tem-25", source: "Mouth", target: "Kʌ səŋ", category: "Body" },
  { id: "tem-26", source: "Beard", target: "Ɔ kek", category: "Body" },

  // Colors
  { id: "tem-27", source: "Black/dark", target: "Sum", category: "Colors" },
  { id: "tem-28", source: "White", target: "Fer", category: "Colors" },
  { id: "tem-29", source: "Red", target: "Bim", category: "Colors" },

  // Numbers
  { id: "tem-30", source: "One", target: "P-in", category: "Numbers" },
  { id: "tem-31", source: "Two", target: "Pɨrʌŋ", category: "Numbers" },
  { id: "tem-32", source: "Three", target: "Pɨsas", category: "Numbers" },
  { id: "tem-33", source: "Four", target: "Panlɛ", category: "Numbers" },
  { id: "tem-34", source: "Five", target: "Tamath", category: "Numbers" },
  { id: "tem-35", source: "Ten", target: "Tɔfɔt", category: "Numbers" },

  // Pronouns & Essentials
  { id: "tem-36", source: "I / me", target: "Minɛ / mi", category: "Pronouns & Essentials" },
  { id: "tem-37", source: "You", target: "Munɔ", category: "Pronouns & Essentials" },
  { id: "tem-38", source: "I don't have", target: "I bayɛ", category: "Pronouns & Essentials" },
  { id: "tem-39", source: "I know", target: "I tʌrʌ", category: "Pronouns & Essentials" },
  { id: "tem-40", source: "What?", target: "Ko-a?", category: "Pronouns & Essentials" },

  // Food & Drink
  { id: "tem-41", source: "Water", target: "Ɔ mʌnt", category: "Food & Drink" },
  { id: "tem-42", source: "Bread", target: "Kʌ bo", category: "Food & Drink" },
  { id: "tem-43", source: "Orange", target: "Ŋ lemre", category: "Food & Drink" },
  { id: "tem-44", source: "Coconut", target: "Kʌ gbara", category: "Food & Drink" },
  { id: "tem-45", source: "Peanut", target: "Mʌ kʌntər", category: "Food & Drink" },
  { id: "tem-46", source: "Onions", target: "Kʌ yaba", category: "Food & Drink" },
  { id: "tem-47", source: "Soft drink", target: "Ŋ sɔf dərink", category: "Food & Drink" },

  // Time & Days
  { id: "tem-48", source: "Today", target: "Thonɔŋ", category: "Time & Days" },
  { id: "tem-49", source: "Tomorrow", target: "Ninʌŋ", category: "Time & Days" },
  { id: "tem-50", source: "Night", target: "Rʌ fɔy", category: "Time & Days" },
  { id: "tem-51", source: "Afternoon", target: "Rəyaŋ", category: "Time & Days" },
  { id: "tem-52", source: "When?", target: "Ɔ lɔkɔ-a?", category: "Time & Days" },

  // Transport & Places
  { id: "tem-53", source: "House", target: "Ŋ seth", category: "Transport & Places" },
  { id: "tem-54", source: "Market", target: "Ro yɔpɔwa", category: "Transport & Places" },
  { id: "tem-55", source: "Road / Street", target: "Ŋ trit", category: "Transport & Places" },
  { id: "tem-56", source: "Car", target: "Ŋ lɔri", category: "Transport & Places" },
  { id: "tem-57", source: "Bus", target: "Ŋ bɔs", category: "Transport & Places" },
  { id: "tem-58", source: "Shop / Store", target: "Ro shɔp", category: "Transport & Places" },
  { id: "tem-59", source: "Window", target: "Ŋ winda", category: "Transport & Places" },
  { id: "tem-60", source: "Door", target: "Kʌ dare", category: "Transport & Places" },

  // Wildlife & Nature
  { id: "tem-61", source: "Tree", target: "Ɔ kənt", category: "Wildlife & Nature" },
  { id: "tem-62", source: "Sand", target: "Kʌ sənt", category: "Wildlife & Nature" },
  { id: "tem-63", source: "Mosquito", target: "Ŋ mis", category: "Wildlife & Nature" },
  { id: "tem-64", source: "Peanut plant/seed", target: "Mʌ kʌntər", category: "Wildlife & Nature" },

  // Adjectives & Feelings
  { id: "tem-65", source: "Happy", target: "Ɔ bɔnɛ", category: "Adjectives & Feelings" },
  { id: "tem-66", source: "Upset", target: "Bansʌ", category: "Adjectives & Feelings" },
  { id: "tem-67", source: "Poor", target: "Mɔnɛ", category: "Adjectives & Feelings" },
  { id: "tem-68", source: "Rich", target: "Yola", category: "Adjectives & Feelings" },
  { id: "tem-69", source: "Plenty", target: "Gbʌthi", category: "Adjectives & Feelings" },
  { id: "tem-70", source: "Enough", target: "Beki", category: "Adjectives & Feelings" },

  // Verbs
  { id: "tem-71", source: "Sit down", target: "Yirʌ", category: "Verbs" },
  { id: "tem-72", source: "Stand up", target: "Təmʌ", category: "Verbs" },
  { id: "tem-73", source: "Stop", target: "Tey", category: "Verbs" },
  { id: "tem-74", source: "Hurry up", target: "Bʌsər", category: "Verbs" },
  { id: "tem-75", source: "Walk", target: "Kɔth", category: "Verbs" },
  { id: "tem-76", source: "Leave me alone", target: "Tey mi", category: "Verbs" },
  { id: "tem-77", source: "Take me / Carry me", target: "Kerʌ mi", category: "Verbs" },
  { id: "tem-78", source: "Shout / Yell", target: "Sɔnkɔ", category: "Verbs" },

  // Everyday Expressions
  { id: "tem-79", source: "Money", target: "Ŋ kala", category: "Everyday Expressions" },
  { id: "tem-80", source: "Bed", target: "Kʌ fənt", category: "Everyday Expressions" },
  { id: "tem-81", source: "Shoe", target: "Ŋ kɔftha", category: "Everyday Expressions" },
  { id: "tem-82", source: "Medication", target: "Ŋ tɔl", category: "Everyday Expressions" },
  { id: "tem-83", source: "Crossroads / Junction", target: "Ŋ yɔnksɔn", category: "Everyday Expressions" },
  { id: "tem-84", source: "Alcohol", target: "Mʌber", category: "Everyday Expressions" },
]

export const temneSentences: Sentence[] = [
  // Greetings
  { id: "tem-s-1", source: "Hello.", target: "Sɛkɛ.", category: "Greetings" },
  { id: "tem-s-2", source: "How are you?", target: "To pɛ mu-a?", category: "Greetings" },
  { id: "tem-s-3", source: "I am fine.", target: "Min yenki.", category: "Greetings" },
  { id: "tem-s-4", source: "I am fine too.", target: "Minɛ so min yenki.", category: "Greetings" },
  { id: "tem-s-5", source: "Good morning.", target: "Ŋdirai.", category: "Greetings" },
  { id: "tem-s-6", source: "Good afternoon.", target: "Ŋpiari.", category: "Greetings" },
  { id: "tem-s-7", source: "Goodbye.", target: "Ɔwa.", category: "Greetings" },
  { id: "tem-s-8", source: "We shall see again.", target: "Iyo, sənʌŋkane so.", category: "Greetings" },
  { id: "tem-s-9", source: "Welcome.", target: "Sɛnɛ.", category: "Greetings" },

  // Introductions
  { id: "tem-s-10", source: "What is your name?", target: "Ŋes ʌmu-a?", category: "Introductions" },
  { id: "tem-s-11", source: "My name is ...", target: "Minɛ yi ...", category: "Introductions" },
  { id: "tem-s-12", source: "I am called ...", target: "Minɛ yi ...", category: "Introductions" },

  // Polite Expressions
  { id: "tem-s-13", source: "Thank you.", target: "Mʌmo.", category: "Polite Expressions" },
  { id: "tem-s-14", source: "Please.", target: "Mari.", category: "Polite Expressions" },
  { id: "tem-s-15", source: "Excuse me.", target: "Kʌbʌri mi.", category: "Polite Expressions" },
  { id: "tem-s-16", source: "I am sorry.", target: "I nɛmthɛnɛ.", category: "Polite Expressions" },
  { id: "tem-s-17", source: "Help me.", target: "Mar mi.", category: "Polite Expressions" },
  { id: "tem-s-18", source: "Leave me alone.", target: "Tey mi.", category: "Polite Expressions" },

  // Everyday Phrases
  { id: "tem-s-19", source: "I don't have.", target: "I bayɛ.", category: "Everyday Phrases" },
  { id: "tem-s-20", source: "I know.", target: "I tʌrʌ.", category: "Everyday Phrases" },
  { id: "tem-s-21", source: "I am full.", target: "Min nʌmrʌ.", category: "Everyday Phrases" },
  { id: "tem-s-22", source: "I am going home.", target: "I kɔnɛ ro seth.", category: "Everyday Phrases" },
  { id: "tem-s-23", source: "I am on my way.", target: "I yi rə roŋ.", category: "Everyday Phrases" },
  { id: "tem-s-24", source: "I'll be back.", target: "I tə kʌl der.", category: "Everyday Phrases" },
  { id: "tem-s-25", source: "Sit down.", target: "Yirʌ.", category: "Everyday Phrases" },
  { id: "tem-s-26", source: "Stand up.", target: "Təmʌ.", category: "Everyday Phrases" },
  { id: "tem-s-27", source: "Hurry up.", target: "Bʌsər.", category: "Everyday Phrases" },

  // Questions
  { id: "tem-s-28", source: "What?", target: "Ko-a?", category: "Questions" },
  { id: "tem-s-29", source: "What are you doing?", target: "Ko mʌŋ yɔ-a?", category: "Questions" },
  { id: "tem-s-30", source: "How much does it cost?", target: "Mɔlɔ-a?", category: "Questions" },
  { id: "tem-s-31", source: "How old are you?", target: "Mɔlɔ təren əŋ ba-a?", category: "Questions" },
  { id: "tem-s-32", source: "How do I...?", target: "To mɛ ...?", category: "Questions" },
  { id: "tem-s-33", source: "When?", target: "Ɔ lɔkɔ-a?", category: "Questions" },
  { id: "tem-s-34", source: "Where are you going?", target: "Reke mʌ kɔnɛ?", category: "Questions" },
]
