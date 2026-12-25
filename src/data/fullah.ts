import type { Word, Sentence } from "../lib/types"

export const fullahWords: Word[] = [
  // Greetings & Expressions
  { id: "ful-1", source: "Hello (to one person)", target: "A jaraama", category: "Greetings & Expressions" },
  { id: "ful-2", source: "Hello (to a group)", target: "On jaraama", category: "Greetings & Expressions" },
  { id: "ful-3", source: "How are you?", target: "Tanaa alaa?", category: "Greetings & Expressions" },
  { id: "ful-4", source: "I am fine (peace only)", target: "Jam tun", category: "Greetings & Expressions" },
  { id: "ful-5", source: "Good morning", target: "A waalii e jam?", category: "Greetings & Expressions" },
  { id: "ful-6", source: "Good afternoon", target: "A ñallii e jam?", category: "Greetings & Expressions" },
  { id: "ful-7", source: "Good evening", target: "A hiirii e jam?", category: "Greetings & Expressions" },
  { id: "ful-8", source: "Welcome", target: "Bisimilla", category: "Greetings & Expressions" },
  { id: "ful-9", source: "Goodbye", target: "Enen e jam", category: "Greetings & Expressions" },
  { id: "ful-10", source: "Thank you", target: "A jaaraama", category: "Greetings & Expressions" },
  { id: "ful-11", source: "Please / excuse me", target: "Accee hakke", category: "Greetings & Expressions" },
  { id: "ful-12", source: "Yes", target: "Hii-hi", category: "Greetings & Expressions" },
  { id: "ful-13", source: "No", target: "Oo'o", category: "Greetings & Expressions" },
  { id: "ful-14", source: "What is your name?", target: "Ko hombo nde innetedaa?", category: "Greetings & Expressions" },
  { id: "ful-15", source: "My name is...", target: "Ko ... innetee-mi", category: "Greetings & Expressions" },

  // Family & People
  { id: "ful-16", source: "Man", target: "Gorko", category: "Family & People" },
  { id: "ful-17", source: "Woman", target: "Debbo", category: "Family & People" },
  { id: "ful-18", source: "Child", target: "Paykun", category: "Family & People" },
  { id: "ful-19", source: "Father", target: "Baaba", category: "Family & People" },
  { id: "ful-20", source: "Mother", target: "Nene / Inna", category: "Family & People" },
  { id: "ful-21", source: "Friend", target: "Giɗɗo", category: "Family & People" },
  { id: "ful-22", source: "Husband", target: "Moodi", category: "Family & People" },
  { id: "ful-23", source: "Wife", target: "Beyngu", category: "Family & People" },

  // Body
  { id: "ful-24", source: "Head", target: "Hoore", category: "Body" },
  { id: "ful-25", source: "Hand", target: "Jungo", category: "Body" },
  { id: "ful-26", source: "Eye", target: "Yitere", category: "Body" },
  { id: "ful-27", source: "Mouth", target: "Hunnduko", category: "Body" },
  { id: "ful-28", source: "Ear", target: "Noppi", category: "Body" },

  // Colors
  { id: "ful-29", source: "Black", target: "Ɓaleejum", category: "Colors" },
  { id: "ful-30", source: "White", target: "Daneejum", category: "Colors" },
  { id: "ful-31", source: "Red", target: "Bodeejum", category: "Colors" },
  { id: "ful-32", source: "Green", target: "Hakojjum", category: "Colors" },
  { id: "ful-33", source: "Yellow", target: "Oolojjum", category: "Colors" },

  // Numbers
  { id: "ful-34", source: "One", target: "Go'o", category: "Numbers" },
  { id: "ful-35", source: "Two", target: "Ɗiɗi", category: "Numbers" },
  { id: "ful-36", source: "Three", target: "Tati", category: "Numbers" },
  { id: "ful-37", source: "Four", target: "Nayi", category: "Numbers" },
  { id: "ful-38", source: "Five", target: "Jowi", category: "Numbers" },
  { id: "ful-39", source: "Six", target: "Jeeɗiɗi", category: "Numbers" },
  { id: "ful-40", source: "Seven", target: "Jeeɗiɗi e go'o", category: "Numbers" },
  { id: "ful-41", source: "Eight", target: "Jeeɗiɗi e ɗiɗi", category: "Numbers" },
  { id: "ful-42", source: "Nine", target: "Jeeɗiɗi e tati", category: "Numbers" },
  { id: "ful-43", source: "Ten", target: "Sappo", category: "Numbers" },

  // Pronouns & Essentials
  { id: "ful-44", source: "I / me", target: "Mi / min", category: "Pronouns & Essentials" },
  { id: "ful-45", source: "You", target: "A / an", category: "Pronouns & Essentials" },
  { id: "ful-46", source: "We / us", target: "En / men", category: "Pronouns & Essentials" },
  { id: "ful-47", source: "This", target: "Ɗoo", category: "Pronouns & Essentials" },
  { id: "ful-48", source: "That", target: "Ɗoon", category: "Pronouns & Essentials" },

  // Food & Drink
  { id: "ful-49", source: "Water", target: "Ndiyam", category: "Food & Drink" },
  { id: "ful-50", source: "Food", target: "Ñaamdu", category: "Food & Drink" },
  { id: "ful-51", source: "Rice", target: "Maaro", category: "Food & Drink" },
  { id: "ful-52", source: "Milk", target: "Kosam", category: "Food & Drink" },
  { id: "ful-53", source: "Meat", target: "Teewu", category: "Food & Drink" },

  // Time & Days
  { id: "ful-54", source: "Today", target: "Hannde", category: "Time & Days" },
  { id: "ful-55", source: "Tomorrow", target: "Janngo", category: "Time & Days" },
  { id: "ful-56", source: "Yesterday", target: "Haŋki", category: "Time & Days" },
  { id: "ful-57", source: "Morning", target: "Subaka", category: "Time & Days" },
  { id: "ful-58", source: "Night", target: "Jamma", category: "Time & Days" },

  // Transport & Places
  { id: "ful-59", source: "House", target: "Suudu", category: "Transport & Places" },
  { id: "ful-60", source: "Market", target: "Luumo", category: "Transport & Places" },
  { id: "ful-61", source: "Road", target: "Laawol", category: "Transport & Places" },
  { id: "ful-62", source: "Town / village", target: "Wuro", category: "Transport & Places" },
  { id: "ful-63", source: "Mosque", target: "Juumirde", category: "Transport & Places" },

  // Verbs
  { id: "ful-64", source: "Come", target: "Aru", category: "Verbs" },
  { id: "ful-65", source: "Go", target: "Yah", category: "Verbs" },
  { id: "ful-66", source: "Eat", target: "Ñaam", category: "Verbs" },
  { id: "ful-67", source: "Drink", target: "Yar", category: "Verbs" },
  { id: "ful-68", source: "Sit down", target: "Jooɗo", category: "Verbs" },
  { id: "ful-69", source: "Speak", target: "Haal", category: "Verbs" },
  { id: "ful-70", source: "See", target: "Yi'", category: "Verbs" },

  // Wildlife & Nature
  { id: "ful-71", source: "Tree", target: "Lekki", category: "Wildlife & Nature" },
  { id: "ful-72", source: "Bush / forest", target: "Ladde", category: "Wildlife & Nature" },
  { id: "ful-73", source: "Cow", target: "Nagge", category: "Wildlife & Nature" },
  { id: "ful-74", source: "Goat", target: "Mbeewa", category: "Wildlife & Nature" },
  { id: "ful-75", source: "Sun", target: "Naange", category: "Wildlife & Nature" },

  // Adjectives & Feelings
  { id: "ful-76", source: "Good", target: "Moƴƴi", category: "Adjectives & Feelings" },
  { id: "ful-77", source: "Bad", target: "Bonɗi", category: "Adjectives & Feelings" },
  { id: "ful-78", source: "Big", target: "Mawɗo", category: "Adjectives & Feelings" },
  { id: "ful-79", source: "Small", target: "Pamaro", category: "Adjectives & Feelings" },
  { id: "ful-80", source: "Happy", target: "Weltii", category: "Adjectives & Feelings" },

  // Everyday Expressions
  { id: "ful-81", source: "Money", target: "Kaalis", category: "Everyday Expressions" },
  { id: "ful-82", source: "Work", target: "Golle", category: "Everyday Expressions" },
  { id: "ful-83", source: "I don't understand", target: "Mi faamaali", category: "Everyday Expressions" },
  { id: "ful-84", source: "I speak a little Pular", target: "Miɗo waawi Pular seeɗa tun", category: "Everyday Expressions" },
  { id: "ful-85", source: "Book", target: "Deftere", category: "Everyday Expressions" },
]

export const fullahSentences: Sentence[] = [
  { id: "ful-s-1", source: "Hello.", target: "A jaraama.", category: "Greetings" },
  { id: "ful-s-2", source: "How are you?", target: "Tanaa alaa?", category: "Greetings" },
  { id: "ful-s-3", source: "I am fine.", target: "Jam tun.", category: "Greetings" },
  { id: "ful-s-4", source: "Good morning.", target: "A waalii e jam?", category: "Greetings" },
  { id: "ful-s-5", source: "Good afternoon.", target: "A ñallii e jam?", category: "Greetings" },
  { id: "ful-s-6", source: "Good evening.", target: "A hiirii e jam?", category: "Greetings" },
  { id: "ful-s-7", source: "Goodbye.", target: "Enen e jam.", category: "Greetings" },
  { id: "ful-s-8", source: "Thank you very much.", target: "A jaaraama no feewi.", category: "Polite Expressions" },
  { id: "ful-s-9", source: "Please excuse me.", target: "Accee hakke.", category: "Polite Expressions" },
  { id: "ful-s-10", source: "I am sorry.", target: "Yaafo.", category: "Polite Expressions" },
  { id: "ful-s-11", source: "What is your name?", target: "Ko hombo nde innetedaa?", category: "Introductions" },
  { id: "ful-s-12", source: "My name is Amadu.", target: "Ko Amadu innetee-mi.", category: "Introductions" },
  { id: "ful-s-13", source: "I don't understand.", target: "Mi faamaali.", category: "Everyday Phrases" },
  { id: "ful-s-14", source: "I speak a little Pular.", target: "Miɗo waawi Pular seeɗa tun.", category: "Everyday Phrases" },
  { id: "ful-s-15", source: "Where is the water?", target: "Hoto ndiyam woni?", category: "Questions" },
  { id: "ful-s-16", source: "Where is the market?", target: "Hoto luumo woni?", category: "Questions" },
  { id: "ful-s-17", source: "How much is it?", target: "No foti?", category: "Questions" },
  { id: "ful-s-18", source: "Come here.", target: "Aru ɗoo.", category: "Everyday Phrases" },
  { id: "ful-s-19", source: "Sit down.", target: "Jooɗo.", category: "Everyday Phrases" },
  { id: "ful-s-20", source: "Let's go.", target: "En jaho.", category: "Everyday Phrases" },
]
