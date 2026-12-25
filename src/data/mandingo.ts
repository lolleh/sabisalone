import type { Word, Sentence } from "../lib/types"

export const mandingoWords: Word[] = [
  // Greetings & Expressions
  { id: "man-1", source: "Hello", target: "I ni ce", category: "Greetings & Expressions" },
  { id: "man-2", source: "Hello (to a group)", target: "Aw ni ce", category: "Greetings & Expressions" },
  { id: "man-3", source: "Good morning", target: "I ni sɔgɔma", category: "Greetings & Expressions" },
  { id: "man-4", source: "Good afternoon / evening", target: "I ni wula", category: "Greetings & Expressions" },
  { id: "man-5", source: "Good night", target: "I ni su", category: "Greetings & Expressions" },
  { id: "man-6", source: "How are you?", target: "I ka kɛnɛ wa?", category: "Greetings & Expressions" },
  { id: "man-7", source: "I am fine", target: "N ka kɛnɛ", category: "Greetings & Expressions" },
  { id: "man-8", source: "Thank you", target: "Abaraka", category: "Greetings & Expressions" },
  { id: "man-9", source: "Please", target: "Dukare", category: "Greetings & Expressions" },
  { id: "man-10", source: "Yes", target: "Haa / Ɔwɔ", category: "Greetings & Expressions" },
  { id: "man-11", source: "No", target: "Ayi", category: "Greetings & Expressions" },
  { id: "man-12", source: "Goodbye", target: "K'an bɛn", category: "Greetings & Expressions" },

  // Family & People
  { id: "man-13", source: "Man", target: "Kewo", category: "Family & People" },
  { id: "man-14", source: "Woman", target: "Musu", category: "Family & People" },
  { id: "man-15", source: "Child", target: "Dindiŋ", category: "Family & People" },
  { id: "man-16", source: "Father", target: "Faama", category: "Family & People" },
  { id: "man-17", source: "Mother", target: "Baamaa", category: "Family & People" },
  { id: "man-18", source: "Friend", target: "Teri", category: "Family & People" },

  // Body
  { id: "man-19", source: "Head", target: "Kuŋ", category: "Body" },
  { id: "man-20", source: "Hand / arm", target: "Bulu", category: "Body" },
  { id: "man-21", source: "Eye", target: "Ñaa", category: "Body" },
  { id: "man-22", source: "Mouth", target: "Da", category: "Body" },
  { id: "man-23", source: "Ear", target: "Tulo", category: "Body" },

  // Colors
  { id: "man-24", source: "Black", target: "Fin", category: "Colors" },
  { id: "man-25", source: "White", target: "Jɛ", category: "Colors" },
  { id: "man-26", source: "Red", target: "Wulen", category: "Colors" },
  { id: "man-27", source: "Green", target: "Jambakere", category: "Colors" },
  { id: "man-28", source: "Yellow", target: "Nɛrɛmukuŋ", category: "Colors" },

  // Numbers
  { id: "man-29", source: "One", target: "Kiliŋ", category: "Numbers" },
  { id: "man-30", source: "Two", target: "Fula", category: "Numbers" },
  { id: "man-31", source: "Three", target: "Saba", category: "Numbers" },
  { id: "man-32", source: "Four", target: "Naani", category: "Numbers" },
  { id: "man-33", source: "Five", target: "Luulu", category: "Numbers" },
  { id: "man-34", source: "Six", target: "Wooro", category: "Numbers" },
  { id: "man-35", source: "Seven", target: "Woroŋwula", category: "Numbers" },
  { id: "man-36", source: "Eight", target: "Seyi", category: "Numbers" },
  { id: "man-37", source: "Nine", target: "Kononto", category: "Numbers" },
  { id: "man-38", source: "Ten", target: "Taŋ", category: "Numbers" },

  // Pronouns & Essentials
  { id: "man-39", source: "I / me", target: "N", category: "Pronouns & Essentials" },
  { id: "man-40", source: "You", target: "I / A", category: "Pronouns & Essentials" },
  { id: "man-41", source: "We", target: "Ŋ / An", category: "Pronouns & Essentials" },
  { id: "man-42", source: "This", target: "Ñiŋ", category: "Pronouns & Essentials" },
  { id: "man-43", source: "What?", target: "Muŋ?", category: "Pronouns & Essentials" },

  // Food & Drink
  { id: "man-44", source: "Water", target: "Ji", category: "Food & Drink" },
  { id: "man-45", source: "Food", target: "Domori", category: "Food & Drink" },
  { id: "man-46", source: "Rice", target: "Malo", category: "Food & Drink" },
  { id: "man-47", source: "Milk", target: "Nɔnɔ", category: "Food & Drink" },
  { id: "man-48", source: "Meat", target: "Subo", category: "Food & Drink" },

  // Time & Days
  { id: "man-49", source: "Today", target: "Bii", category: "Time & Days" },
  { id: "man-50", source: "Tomorrow", target: "Siniŋ", category: "Time & Days" },
  { id: "man-51", source: "Yesterday", target: "Kunuŋ", category: "Time & Days" },
  { id: "man-52", source: "Morning", target: "Sɔgɔma", category: "Time & Days" },
  { id: "man-53", source: "Night", target: "Suu", category: "Time & Days" },

  // Transport & Places
  { id: "man-54", source: "House", target: "Buu / Suu", category: "Transport & Places" },
  { id: "man-55", source: "Market", target: "Lumo", category: "Transport & Places" },
  { id: "man-56", source: "Road", target: "Sila", category: "Transport & Places" },
  { id: "man-57", source: "Town", target: "Sate", category: "Transport & Places" },
  { id: "man-58", source: "School", target: "Karantaa", category: "Transport & Places" },

  // Verbs
  { id: "man-59", source: "Come", target: "Naa", category: "Verbs" },
  { id: "man-60", source: "Go", target: "Taa", category: "Verbs" },
  { id: "man-61", source: "Eat", target: "Domɔ", category: "Verbs" },
  { id: "man-62", source: "Drink", target: "Miŋ", category: "Verbs" },
  { id: "man-63", source: "Sit down", target: "Si", category: "Verbs" },
  { id: "man-64", source: "Stand up", target: "Wuli", category: "Verbs" },
  { id: "man-65", source: "Speak", target: "Kuma", category: "Verbs" },

  // Wildlife & Nature
  { id: "man-66", source: "Tree", target: "Yiro", category: "Wildlife & Nature" },
  { id: "man-67", source: "Sun", target: "Tili", category: "Wildlife & Nature" },
  { id: "man-68", source: "Rain", target: "Sanji", category: "Wildlife & Nature" },
  { id: "man-69", source: "Dog", target: "Wulu", category: "Wildlife & Nature" },
  { id: "man-70", source: "Goat", target: "Baa", category: "Wildlife & Nature" },

  // Adjectives & Feelings
  { id: "man-71", source: "Good", target: "Beti / Nyuman", category: "Adjectives & Feelings" },
  { id: "man-72", source: "Bad", target: "Jugu", category: "Adjectives & Feelings" },
  { id: "man-73", source: "Big", target: "Baa", category: "Adjectives & Feelings" },
  { id: "man-74", source: "Small", target: "Ndiŋ", category: "Adjectives & Feelings" },
  { id: "man-75", source: "Happy", target: "Seewoo", category: "Adjectives & Feelings" },

  // Everyday Expressions
  { id: "man-76", source: "Money", target: "Koodi", category: "Everyday Expressions" },
  { id: "man-77", source: "Work", target: "Baaroo", category: "Everyday Expressions" },
  { id: "man-78", source: "I don't understand", target: "N m'a faamu", category: "Everyday Expressions" },
  { id: "man-79", source: "How much is this?", target: "Ñiŋ joli le mu?", category: "Everyday Expressions" },
  { id: "man-80", source: "Book", target: "Kitabu", category: "Everyday Expressions" },
]

export const mandingoSentences: Sentence[] = [
  { id: "man-s-1", source: "Hello.", target: "I ni ce.", category: "Greetings" },
  { id: "man-s-2", source: "How are you?", target: "I ka kɛnɛ wa?", category: "Greetings" },
  { id: "man-s-3", source: "I am fine.", target: "N ka kɛnɛ.", category: "Greetings" },
  { id: "man-s-4", source: "Good morning.", target: "I ni sɔgɔma.", category: "Greetings" },
  { id: "man-s-5", source: "Good evening.", target: "I ni wula.", category: "Greetings" },
  { id: "man-s-6", source: "Thank you.", target: "Abaraka.", category: "Polite Expressions" },
  { id: "man-s-7", source: "Please.", target: "Dukare.", category: "Polite Expressions" },
  { id: "man-s-8", source: "I am sorry.", target: "Hakɛ to.", category: "Polite Expressions" },
  { id: "man-s-9", source: "What is your name?", target: "I tɔgɔ di?", category: "Introductions" },
  { id: "man-s-10", source: "My name is...", target: "N tɔgɔ ye ...", category: "Introductions" },
  { id: "man-s-11", source: "Where are you going?", target: "I be taa minto?", category: "Questions" },
  { id: "man-s-12", source: "I am going to the market.", target: "N be taa lumo la.", category: "Everyday Phrases" },
  { id: "man-s-13", source: "Come here.", target: "Naa jaŋ.", category: "Everyday Phrases" },
  { id: "man-s-14", source: "Sit down.", target: "Si jaŋ.", category: "Everyday Phrases" },
  { id: "man-s-15", source: "I don't understand.", target: "N m'a faamu.", category: "Everyday Phrases" },
  { id: "man-s-16", source: "How much is this?", target: "Ñiŋ joli le mu?", category: "Questions" },
  { id: "man-s-17", source: "Where is water?", target: "Ji be mintoo?", category: "Questions" },
  { id: "man-s-18", source: "Goodbye.", target: "K'an bɛn.", category: "Greetings" },
  { id: "man-s-19", source: "Welcome.", target: "I bisimila.", category: "Greetings" },
  { id: "man-s-20", source: "There is no trouble.", target: "Hɛrɛ tɛ.", category: "Polite Expressions" },
]
