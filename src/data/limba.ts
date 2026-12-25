import type { Word, Sentence } from "../lib/types"

export const limbaWords: Word[] = [
  // Greetings & Expressions
  { id: "lim-1", source: "Good morning", target: "Hɛribahure wɛndama", category: "Greetings & Expressions" },
  { id: "lim-2", source: "Good afternoon", target: "Nwali", category: "Greetings & Expressions" },
  { id: "lim-3", source: "Good evening", target: "Hɛribayiŋe", category: "Greetings & Expressions" },
  { id: "lim-4", source: "Hello / thanks", target: "Nwali", category: "Greetings & Expressions" },
  { id: "lim-5", source: "Yes", target: "Iyo", category: "Greetings & Expressions" },
  { id: "lim-6", source: "Thank God / thanks", target: "Alathanthu", category: "Greetings & Expressions" },
  { id: "lim-7", source: "I am sorry", target: "Thɔɔrɔ nɛɛ", category: "Greetings & Expressions" },
  { id: "lim-8", source: "What is your name?", target: "Mbɛ kenda?", category: "Greetings & Expressions" },
  { id: "lim-9", source: "My name is...", target: "Yama dɔma ...", category: "Greetings & Expressions" },
  { id: "lim-10", source: "And you?", target: "Ambu yi?", category: "Greetings & Expressions" },

  // Family & People
  { id: "lim-11", source: "Man", target: "Wathɔŋ", category: "Family & People" },
  { id: "lim-12", source: "Woman", target: "Wɔyɔŋ", category: "Family & People" },
  { id: "lim-13", source: "Child", target: "Wath", category: "Family & People" },
  { id: "lim-14", source: "Father", target: "Pa", category: "Family & People" },
  { id: "lim-15", source: "Mother", target: "Ya", category: "Family & People" },
  { id: "lim-16", source: "Friend", target: "Yathki", category: "Family & People" },

  // Body
  { id: "lim-17", source: "Head", target: "Bɔŋ", category: "Body" },
  { id: "lim-18", source: "Hand", target: "Sɔkɔ", category: "Body" },
  { id: "lim-19", source: "Eye", target: "Fɔrɛ", category: "Body" },
  { id: "lim-20", source: "Mouth", target: "Tɛŋ", category: "Body" },
  { id: "lim-21", source: "Ear", target: "Lɛnsɛ", category: "Body" },

  // Colors
  { id: "lim-22", source: "Black", target: "Bili", category: "Colors" },
  { id: "lim-23", source: "White", target: "Fufɛ", category: "Colors" },
  { id: "lim-24", source: "Red", target: "Kpɔlɔ", category: "Colors" },
  { id: "lim-25", source: "Green", target: "Gbili", category: "Colors" },
  { id: "lim-26", source: "Yellow", target: "Yɔlɔ", category: "Colors" },

  // Numbers
  { id: "lim-27", source: "One", target: "Hanthin", category: "Numbers" },
  { id: "lim-28", source: "Two", target: "Kale", category: "Numbers" },
  { id: "lim-29", source: "Three", target: "Kata", category: "Numbers" },
  { id: "lim-30", source: "Four", target: "Kaniŋ", category: "Numbers" },
  { id: "lim-31", source: "Five", target: "Kasɔhi", category: "Numbers" },
  { id: "lim-32", source: "Six", target: "Kasɔŋ-hanthin", category: "Numbers" },
  { id: "lim-33", source: "Seven", target: "Kasɔŋ-kale", category: "Numbers" },
  { id: "lim-34", source: "Eight", target: "Kasɔŋ-kata", category: "Numbers" },
  { id: "lim-35", source: "Nine", target: "Kasɔŋ-kaniŋ", category: "Numbers" },
  { id: "lim-36", source: "Ten", target: "Kɔhi", category: "Numbers" },

  // Pronouns & Essentials
  { id: "lim-37", source: "I / me", target: "Yama", category: "Pronouns & Essentials" },
  { id: "lim-38", source: "You", target: "Yi", category: "Pronouns & Essentials" },
  { id: "lim-39", source: "This", target: "Mu", category: "Pronouns & Essentials" },
  { id: "lim-40", source: "What?", target: "Mbɛ?", category: "Pronouns & Essentials" },
  { id: "lim-41", source: "Where?", target: "Kama?", category: "Pronouns & Essentials" },

  // Food & Drink
  { id: "lim-42", source: "Water", target: "Mɛnthe", category: "Food & Drink" },
  { id: "lim-43", source: "Food", target: "Diyɛ", category: "Food & Drink" },
  { id: "lim-44", source: "Rice", target: "Pɛlɛ", category: "Food & Drink" },
  { id: "lim-45", source: "Soup / sauce", target: "Suba", category: "Food & Drink" },
  { id: "lim-46", source: "Palm oil", target: "Tɔlɔ", category: "Food & Drink" },

  // Time & Days
  { id: "lim-47", source: "Today", target: "Thɔŋ", category: "Time & Days" },
  { id: "lim-48", source: "Tomorrow", target: "Ninɛ", category: "Time & Days" },
  { id: "lim-49", source: "Morning", target: "Wɛndama", category: "Time & Days" },
  { id: "lim-50", source: "Afternoon", target: "Gbɛɛn", category: "Time & Days" },
  { id: "lim-51", source: "Evening", target: "Hɔnkɔlɛ", category: "Time & Days" },

  // Transport & Places
  { id: "lim-52", source: "House", target: "Kaŋ", category: "Transport & Places" },
  { id: "lim-53", source: "Town", target: "Ka mɛti", category: "Transport & Places" },
  { id: "lim-54", source: "Road", target: "Bɔŋkɔ", category: "Transport & Places" },
  { id: "lim-55", source: "Market", target: "Luma", category: "Transport & Places" },
  { id: "lim-56", source: "School", target: "Sukulu", category: "Transport & Places" },

  // Verbs
  { id: "lim-57", source: "Come", target: "Pɛ", category: "Verbs" },
  { id: "lim-58", source: "Go", target: "Kɔ", category: "Verbs" },
  { id: "lim-59", source: "Eat", target: "Di", category: "Verbs" },
  { id: "lim-60", source: "Drink", target: "Mɔŋ", category: "Verbs" },
  { id: "lim-61", source: "Sit down", target: "Dɔŋɔ", category: "Verbs" },
  { id: "lim-62", source: "Stand up", target: "Yɔkɔ", category: "Verbs" },
  { id: "lim-63", source: "Sleep", target: "Wɛndama", category: "Verbs" },

  // Wildlife & Nature
  { id: "lim-64", source: "Tree", target: "Tɔŋ", category: "Wildlife & Nature" },
  { id: "lim-65", source: "Sun", target: "Sɔlɛ", category: "Wildlife & Nature" },
  { id: "lim-66", source: "Water (river)", target: "Mɛnthe", category: "Wildlife & Nature" },
  { id: "lim-67", source: "Dog", target: "Bilɛ", category: "Wildlife & Nature" },
  { id: "lim-68", source: "Goat", target: "Bɛlɛ", category: "Wildlife & Nature" },

  // Adjectives & Feelings
  { id: "lim-69", source: "Good", target: "Bɛthɛ", category: "Adjectives & Feelings" },
  { id: "lim-70", source: "Bad", target: "Bɔrɔ", category: "Adjectives & Feelings" },
  { id: "lim-71", source: "Big", target: "Bɔnɔ", category: "Adjectives & Feelings" },
  { id: "lim-72", source: "Small", target: "Thɛni", category: "Adjectives & Feelings" },
  { id: "lim-73", source: "Happy", target: "Sɛlɛn", category: "Adjectives & Feelings" },

  // Everyday Expressions
  { id: "lim-74", source: "Money", target: "Kɔpiri", category: "Everyday Expressions" },
  { id: "lim-75", source: "Book", target: "Buk", category: "Everyday Expressions" },
  { id: "lim-76", source: "Work", target: "Yɛŋkɛ", category: "Everyday Expressions" },
  { id: "lim-77", source: "I don't know", target: "N tɛ tɔ", category: "Everyday Expressions" },
  { id: "lim-78", source: "Maybe", target: "Sina", category: "Everyday Expressions" },
]

export const limbaSentences: Sentence[] = [
  { id: "lim-s-1", source: "Good morning.", target: "Hɛribahure wɛndama.", category: "Greetings" },
  { id: "lim-s-2", source: "Yes, hello sir.", target: "Iyo, hɛmɔŋ inwali.", category: "Greetings" },
  { id: "lim-s-3", source: "What is your name?", target: "Mbɛ kenda?", category: "Introductions" },
  { id: "lim-s-4", source: "My name is Musa, and you?", target: "Yama dɔma Musa, ambu yi?", category: "Introductions" },
  { id: "lim-s-5", source: "I am Kaba.", target: "Yama Kaba.", category: "Introductions" },
  { id: "lim-s-6", source: "Good afternoon, Fatu.", target: "Nwali Fathu.", category: "Greetings" },
  { id: "lim-s-7", source: "Yes Ami, how is the afternoon?", target: "Iyo Ami, nama gbɛɛn baŋ?", category: "Greetings" },
  { id: "lim-s-8", source: "Thanks be to God.", target: "Alathanthu.", category: "Polite Expressions" },
  { id: "lim-s-9", source: "Where are you going?", target: "Kama yi key?", category: "Questions" },
  { id: "lim-s-10", source: "I am going to town.", target: "Yando key ka mɛti.", category: "Everyday Phrases" },
  { id: "lim-s-11", source: "Good evening, Pa Sori.", target: "Hɛribayiŋe Pa Sori.", category: "Greetings" },
  { id: "lim-s-12", source: "Yes Dora, how is the evening?", target: "Iyo Dora nama hɔnkɔlɛ baŋ?", category: "Greetings" },
  { id: "lim-s-13", source: "Thanks to God, what about you?", target: "Alathanthu, ambu yi?", category: "Greetings" },
  { id: "lim-s-14", source: "It is difficult.", target: "A kaahi ye.", category: "Everyday Phrases" },
  { id: "lim-s-15", source: "What is wrong with you?", target: "Mbɛmu niyɔ yi?", category: "Questions" },
  { id: "lim-s-16", source: "I have a stomach ache.", target: "Kotho haŋ huna yama thɔŋ.", category: "Everyday Phrases" },
  { id: "lim-s-17", source: "I am very sorry.", target: "Thɔɔrɔ nɛɛ.", category: "Polite Expressions" },
  { id: "lim-s-18", source: "Come here.", target: "Pɛ nde.", category: "Everyday Phrases" },
  { id: "lim-s-19", source: "Sit down.", target: "Dɔŋɔ.", category: "Everyday Phrases" },
  { id: "lim-s-20", source: "Thank you.", target: "Nwali.", category: "Polite Expressions" },
]
