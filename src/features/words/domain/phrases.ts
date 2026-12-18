import type { WordRow } from "./cards";
import { type Translations, type WordLanguage, wordIn, wordLanguages } from "./words";

// Språkträning: everyday phrases and common words a tourist needs, with no photo behind them. A starter set comes with the
// app (below); more can be fetched with the AI and are kept on this phone (`extras`). Everything is in Swedish and in all
// four languages, sorted into categories, and a phrase can name the words it uses (`uses`) so a word being practised can
// show a phrase it is in. Pure helpers, so they are tested without a browser.

export const phraseCategories = [
  { id: "hej", label: "Hälsa och artighet" },
  { id: "mat", label: "Äta och dricka" },
  { id: "handla", label: "Handla" },
  { id: "resa", label: "Hitta och resa" },
  { id: "bo", label: "Bo" },
  { id: "hjalp", label: "Hjälp och hälsa" },
  { id: "prata", label: "Småprata" },
] as const;

export type PhraseCategory = (typeof phraseCategories)[number]["id"];

export const categoryLabel = (id: PhraseCategory) => phraseCategories.find((entry) => entry.id === id)?.label ?? id;

export const isPhraseCategory = (value: unknown): value is PhraseCategory => phraseCategories.some((entry) => entry.id === value);

/** What an item is: a single word (a glosa) or a whole phrase. */
export type PhraseKind = "word" | "phrase";

/** A word or phrase with its Swedish text and its names in the languages it is known in. */
export type Phrase = {
  id: string;
  kind: PhraseKind;
  category: PhraseCategory;
  swedish: string;
  words: Translations;
  /** The Swedish words (lower case) a phrase is about, so a word being practised can show it as an example. */
  uses: readonly string[];
  /** Fetched with the AI and kept on this phone, not from the starter set. */
  fetched: boolean;
};

/** A text as it is compared: lower case, no punctuation at the end, single spaces. The same rule as the server's. */
export function textKey(text: string): string {
  return text
    .toLowerCase()
    .replace(/[.!?…\s]+$/u, "")
    .replace(/\s+/g, " ")
    .trim();
}

type Row = [category: PhraseCategory, swedish: string, en: string, es: string, de: string, fr: string, ...uses: string[]];

const make = (kind: PhraseKind, [category, swedish, en, es, de, fr, ...uses]: Row): Phrase => ({
  id: `${kind === "word" ? "w" : "p"}:${textKey(swedish)}`,
  kind,
  category,
  swedish,
  words: { en, es, de, fr },
  uses,
  fetched: false,
});

const starterPhraseRows: Row[] = [
  // Hälsa och artighet
  ["hej", "Hej!", "Hello!", "¡Hola!", "Hallo!", "Bonjour !"],
  ["hej", "God morgon", "Good morning", "Buenos días", "Guten Morgen", "Bonjour"],
  ["hej", "God kväll", "Good evening", "Buenas noches", "Guten Abend", "Bonsoir"],
  ["hej", "Hej då", "Goodbye", "Adiós", "Auf Wiedersehen", "Au revoir"],
  ["hej", "Tack så mycket", "Thank you very much", "Muchas gracias", "Vielen Dank", "Merci beaucoup", "tack"],
  ["hej", "Varsågod", "You're welcome", "De nada", "Bitte", "De rien"],
  ["hej", "Ursäkta mig", "Excuse me", "Disculpe", "Entschuldigung", "Excusez-moi"],
  ["hej", "Förlåt", "Sorry", "Lo siento", "Es tut mir leid", "Désolé"],
  ["hej", "Ja, tack", "Yes, please", "Sí, por favor", "Ja, bitte", "Oui, s'il vous plaît", "ja", "snälla"],
  ["hej", "Nej, tack", "No, thank you", "No, gracias", "Nein, danke", "Non, merci", "nej", "tack"],
  ["hej", "Jag förstår inte", "I don't understand", "No entiendo", "Ich verstehe nicht", "Je ne comprends pas"],
  ["hej", "Kan du tala långsammare?", "Can you speak more slowly?", "¿Puede hablar más despacio?", "Können Sie langsamer sprechen?", "Pouvez-vous parler plus lentement ?"],
  ["hej", "Talar du engelska?", "Do you speak English?", "¿Habla inglés?", "Sprechen Sie Englisch?", "Parlez-vous anglais ?"],
  ["hej", "Jag heter …", "My name is …", "Me llamo …", "Ich heiße …", "Je m'appelle …"],
  ["hej", "Trevligt att träffas", "Nice to meet you", "Mucho gusto", "Freut mich", "Enchanté"],
  // Äta och dricka
  ["mat", "Ett bord för två, tack", "A table for two, please", "Una mesa para dos, por favor", "Einen Tisch für zwei, bitte", "Une table pour deux, s'il vous plaît", "bord", "snälla"],
  ["mat", "Kan jag få menyn?", "Can I have the menu, please?", "¿Me trae la carta, por favor?", "Kann ich die Speisekarte haben?", "Puis-je avoir la carte ?", "meny"],
  ["mat", "Jag skulle vilja ha …", "I would like …", "Quisiera …", "Ich hätte gern …", "Je voudrais …"],
  ["mat", "Ett glas vatten, tack", "A glass of water, please", "Un vaso de agua, por favor", "Ein Glas Wasser, bitte", "Un verre d'eau, s'il vous plaît", "vatten", "snälla"],
  ["mat", "Vad kan du rekommendera?", "What do you recommend?", "¿Qué me recomienda?", "Was empfehlen Sie?", "Que me recommandez-vous ?"],
  ["mat", "Jag är allergisk mot nötter", "I'm allergic to nuts", "Soy alérgico/a a los frutos secos", "Ich bin allergisch gegen Nüsse", "Je suis allergique aux noix"],
  ["mat", "Är det här vegetariskt?", "Is this vegetarian?", "¿Esto es vegetariano?", "Ist das vegetarisch?", "Est-ce végétarien ?"],
  ["mat", "Notan, tack", "The bill, please", "La cuenta, por favor", "Die Rechnung, bitte", "L'addition, s'il vous plaît", "nota", "snälla"],
  ["mat", "Det var jättegott", "That was delicious", "Estaba muy rico", "Das war sehr lecker", "C'était délicieux"],
  ["mat", "Kan jag betala med kort?", "Can I pay by card?", "¿Puedo pagar con tarjeta?", "Kann ich mit Karte bezahlen?", "Puis-je payer par carte ?"],
  ["mat", "Skål!", "Cheers!", "¡Salud!", "Prost!", "Santé !"],
  ["mat", "Ett kaffe med mjölk, tack", "A coffee with milk, please", "Un café con leche, por favor", "Einen Kaffee mit Milch, bitte", "Un café au lait, s'il vous plaît", "kaffe", "mjölk", "snälla"],
  // Handla
  ["handla", "Hur mycket kostar det?", "How much does it cost?", "¿Cuánto cuesta?", "Wie viel kostet das?", "Combien ça coûte ?"],
  ["handla", "Det är för dyrt", "It's too expensive", "Es demasiado caro", "Das ist zu teuer", "C'est trop cher", "dyr"],
  ["handla", "Har ni en mindre storlek?", "Do you have a smaller size?", "¿Tienen una talla más pequeña?", "Haben Sie eine kleinere Größe?", "Avez-vous une taille plus petite ?"],
  ["handla", "Jag tittar bara", "I'm just looking", "Solo estoy mirando", "Ich schaue nur", "Je regarde seulement"],
  ["handla", "Jag tar den", "I'll take it", "Me lo llevo", "Ich nehme es", "Je le prends"],
  ["handla", "Var finns kassan?", "Where is the checkout?", "¿Dónde está la caja?", "Wo ist die Kasse?", "Où est la caisse ?"],
  ["handla", "Kan jag få en påse?", "Can I have a bag?", "¿Me da una bolsa?", "Kann ich eine Tüte haben?", "Puis-je avoir un sac ?", "väska"],
  ["handla", "När öppnar ni?", "When do you open?", "¿A qué hora abren?", "Wann öffnen Sie?", "À quelle heure ouvrez-vous ?", "öppen"],
  ["handla", "Var kan jag köpa vatten?", "Where can I buy water?", "¿Dónde puedo comprar agua?", "Wo kann ich Wasser kaufen?", "Où puis-je acheter de l'eau ?", "vatten"],
  ["handla", "Kan jag få ett kvitto?", "Can I have a receipt?", "¿Me da el recibo?", "Kann ich eine Quittung haben?", "Puis-je avoir un reçu ?"],
  // Hitta och resa
  ["resa", "Var ligger toaletten?", "Where is the toilet?", "¿Dónde está el baño?", "Wo ist die Toilette?", "Où sont les toilettes ?", "toalett"],
  ["resa", "Hur kommer jag till stationen?", "How do I get to the station?", "¿Cómo llego a la estación?", "Wie komme ich zum Bahnhof?", "Comment aller à la gare ?", "station"],
  ["resa", "En biljett till centrum, tack", "One ticket to the city centre, please", "Un billete para el centro, por favor", "Eine Fahrkarte ins Zentrum, bitte", "Un billet pour le centre-ville, s'il vous plaît", "biljett", "snälla"],
  ["resa", "Från vilken perrong går tåget?", "Which platform does the train leave from?", "¿De qué andén sale el tren?", "Von welchem Gleis fährt der Zug ab?", "De quel quai part le train ?", "tåg"],
  ["resa", "Går den här bussen till flygplatsen?", "Does this bus go to the airport?", "¿Este autobús va al aeropuerto?", "Fährt dieser Bus zum Flughafen?", "Ce bus va-t-il à l'aéroport ?", "buss", "flygplats"],
  ["resa", "Kan du visa mig på kartan?", "Can you show me on the map?", "¿Puede mostrármelo en el mapa?", "Können Sie mir das auf der Karte zeigen?", "Pouvez-vous me le montrer sur la carte ?"],
  ["resa", "Är det långt härifrån?", "Is it far from here?", "¿Está lejos de aquí?", "Ist es weit von hier?", "Est-ce loin d'ici ?"],
  ["resa", "Rakt fram, sedan till vänster", "Straight ahead, then turn left", "Todo recto, luego a la izquierda", "Geradeaus, dann links", "Tout droit, puis à gauche", "rakt fram", "vänster"],
  ["resa", "Kan du ringa efter en taxi?", "Can you call a taxi?", "¿Puede llamar a un taxi?", "Können Sie ein Taxi rufen?", "Pouvez-vous appeler un taxi ?", "taxi"],
  ["resa", "Till flygplatsen, tack", "To the airport, please", "Al aeropuerto, por favor", "Zum Flughafen, bitte", "À l'aéroport, s'il vous plaît", "flygplats", "snälla"],
  // Bo
  ["bo", "Jag har en bokning", "I have a reservation", "Tengo una reserva", "Ich habe eine Reservierung", "J'ai une réservation"],
  ["bo", "Har ni något rum ledigt?", "Do you have a room available?", "¿Tienen una habitación libre?", "Haben Sie ein Zimmer frei?", "Avez-vous une chambre libre ?", "rum"],
  ["bo", "Vad är wifi-lösenordet?", "What is the wifi password?", "¿Cuál es la contraseña del wifi?", "Wie lautet das WLAN-Passwort?", "Quel est le mot de passe du wifi ?"],
  ["bo", "När serveras frukosten?", "What time is breakfast?", "¿A qué hora es el desayuno?", "Wann gibt es Frühstück?", "À quelle heure est le petit-déjeuner ?"],
  ["bo", "Kan jag få en handduk till?", "Can I have an extra towel?", "¿Me puede dar otra toalla?", "Kann ich noch ein Handtuch haben?", "Puis-je avoir une serviette supplémentaire ?", "handduk"],
  ["bo", "Nyckeln fungerar inte", "The key doesn't work", "La llave no funciona", "Der Schlüssel funktioniert nicht", "La clé ne marche pas", "nyckel"],
  ["bo", "Jag vill checka ut", "I would like to check out", "Quisiera hacer el check-out", "Ich möchte auschecken", "Je voudrais faire le check-out"],
  ["bo", "Kan vi lämna väskorna här?", "Can we leave our bags here?", "¿Podemos dejar las maletas aquí?", "Können wir unser Gepäck hier lassen?", "Pouvons-nous laisser nos bagages ici ?", "väska"],
  // Hjälp och hälsa
  ["hjalp", "Hjälp!", "Help!", "¡Socorro!", "Hilfe!", "Au secours !", "hjälp"],
  ["hjalp", "Jag behöver en läkare", "I need a doctor", "Necesito un médico", "Ich brauche einen Arzt", "J'ai besoin d'un médecin", "läkare"],
  ["hjalp", "Ring efter en ambulans", "Call an ambulance", "Llame a una ambulancia", "Rufen Sie einen Krankenwagen", "Appelez une ambulance"],
  ["hjalp", "Jag har tappat min väska", "I've lost my bag", "He perdido mi bolso", "Ich habe meine Tasche verloren", "J'ai perdu mon sac", "väska"],
  ["hjalp", "Var finns närmaste apotek?", "Where is the nearest pharmacy?", "¿Dónde está la farmacia más cercana?", "Wo ist die nächste Apotheke?", "Où est la pharmacie la plus proche ?", "apotek"],
  ["hjalp", "Jag mår dåligt", "I feel sick", "Me encuentro mal", "Mir ist schlecht", "Je me sens mal"],
  ["hjalp", "Det gör ont här", "It hurts here", "Me duele aquí", "Hier tut es weh", "J'ai mal ici"],
  ["hjalp", "Ring polisen", "Call the police", "Llame a la policía", "Rufen Sie die Polizei", "Appelez la police", "polis"],
  ["hjalp", "Jag har blivit bestulen", "I've been robbed", "Me han robado", "Ich wurde bestohlen", "On m'a volé"],
  // Småprata
  ["prata", "Var kommer du ifrån?", "Where are you from?", "¿De dónde eres?", "Woher kommen Sie?", "D'où venez-vous ?"],
  ["prata", "Jag kommer från Sverige", "I'm from Sweden", "Soy de Suecia", "Ich komme aus Schweden", "Je viens de Suède"],
  ["prata", "Hur mår du?", "How are you?", "¿Cómo estás?", "Wie geht es Ihnen?", "Comment allez-vous ?"],
  ["prata", "Bra, tack, och du?", "Fine, thanks, and you?", "Bien, gracias, ¿y tú?", "Gut, danke, und Ihnen?", "Bien, merci, et vous ?", "tack"],
  ["prata", "Det är jättefint här", "It's very beautiful here", "Es muy bonito aquí", "Es ist sehr schön hier", "C'est très beau ici"],
  ["prata", "Vad heter det här?", "What's this called?", "¿Cómo se llama esto?", "Wie heißt das?", "Comment ça s'appelle ?"],
  ["prata", "Kan du hjälpa mig?", "Can you help me?", "¿Puede ayudarme?", "Können Sie mir helfen?", "Pouvez-vous m'aider ?", "hjälp"],
  ["prata", "Kan du ta ett foto på oss?", "Can you take a photo of us?", "¿Puede hacernos una foto?", "Können Sie ein Foto von uns machen?", "Pouvez-vous nous prendre en photo ?"],
  ["prata", "Ha en trevlig dag!", "Have a nice day!", "¡Que tenga un buen día!", "Einen schönen Tag noch!", "Bonne journée !"],
  ["prata", "Vi ses!", "See you!", "¡Hasta luego!", "Bis später!", "À bientôt !"],
];

const starterWordRows: Row[] = [
  ["mat", "bord", "table", "la mesa", "der Tisch", "la table"],
  ["mat", "vatten", "water", "el agua", "das Wasser", "l'eau"],
  ["mat", "kaffe", "coffee", "el café", "der Kaffee", "le café"],
  ["mat", "te", "tea", "el té", "der Tee", "le thé"],
  ["mat", "öl", "beer", "la cerveza", "das Bier", "la bière"],
  ["mat", "vin", "wine", "el vino", "der Wein", "le vin"],
  ["mat", "mjölk", "milk", "la leche", "die Milch", "le lait"],
  ["mat", "bröd", "bread", "el pan", "das Brot", "le pain"],
  ["mat", "nota", "bill", "la cuenta", "die Rechnung", "l'addition"],
  ["mat", "meny", "menu", "la carta", "die Speisekarte", "la carte"],
  ["hej", "ja", "yes", "sí", "ja", "oui"],
  ["hej", "nej", "no", "no", "nein", "non"],
  ["hej", "tack", "thank you", "gracias", "danke", "merci"],
  ["hej", "hej", "hello", "hola", "hallo", "bonjour"],
  ["hej", "snälla", "please", "por favor", "bitte", "s'il vous plaît"],
  ["handla", "dyr", "expensive", "caro", "teuer", "cher"],
  ["handla", "billig", "cheap", "barato", "billig", "bon marché"],
  ["handla", "öppen", "open", "abierto", "geöffnet", "ouvert"],
  ["handla", "stängd", "closed", "cerrado", "geschlossen", "fermé"],
  ["handla", "pengar", "money", "el dinero", "das Geld", "l'argent"],
  ["handla", "väska", "bag", "la bolsa", "die Tasche", "le sac"],
  ["resa", "toalett", "toilet", "el baño", "die Toilette", "les toilettes"],
  ["resa", "höger", "right", "la derecha", "rechts", "la droite"],
  ["resa", "vänster", "left", "la izquierda", "links", "la gauche"],
  ["resa", "rakt fram", "straight ahead", "todo recto", "geradeaus", "tout droit"],
  ["resa", "station", "station", "la estación", "der Bahnhof", "la gare"],
  ["resa", "flygplats", "airport", "el aeropuerto", "der Flughafen", "l'aéroport"],
  ["resa", "buss", "bus", "el autobús", "der Bus", "le bus"],
  ["resa", "tåg", "train", "el tren", "der Zug", "le train"],
  ["resa", "taxi", "taxi", "el taxi", "das Taxi", "le taxi"],
  ["resa", "biljett", "ticket", "el billete", "die Fahrkarte", "le billet"],
  ["resa", "pass", "passport", "el pasaporte", "der Reisepass", "le passeport"],
  ["bo", "rum", "room", "la habitación", "das Zimmer", "la chambre"],
  ["bo", "nyckel", "key", "la llave", "der Schlüssel", "la clé"],
  ["bo", "handduk", "towel", "la toalla", "das Handtuch", "la serviette"],
  ["hjalp", "hjälp", "help", "la ayuda", "die Hilfe", "l'aide"],
  ["hjalp", "apotek", "pharmacy", "la farmacia", "die Apotheke", "la pharmacie"],
  ["hjalp", "läkare", "doctor", "el médico", "der Arzt", "le médecin"],
  ["hjalp", "polis", "police", "la policía", "die Polizei", "la police"],
  ["prata", "idag", "today", "hoy", "heute", "aujourd'hui"],
  ["prata", "imorgon", "tomorrow", "mañana", "morgen", "demain"],
];

/** The phrases and words that come with the app. */
export const starterItems: readonly Phrase[] = [...starterPhraseRows.map((row) => make("phrase", row)), ...starterWordRows.map((row) => make("word", row))];

// What was fetched --------------------------------------------------------------------------------------------------

export const extrasStorageKey = "livskoll-language-extra-v1";
export const maxExtras = 300;

const isNames = (value: unknown): value is Translations =>
  typeof value === "object" && value !== null && wordLanguages.every((language) => typeof (value as Record<string, unknown>)[language] === "string");

const isExtra = (value: unknown): value is Phrase =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as Phrase).id === "string" &&
  ((value as Phrase).kind === "word" || (value as Phrase).kind === "phrase") &&
  isPhraseCategory((value as Phrase).category) &&
  typeof (value as Phrase).swedish === "string" &&
  (value as Phrase).swedish !== "" &&
  isNames((value as Phrase).words);

/** The words and phrases fetched before, newest first; what is not one this code wrote is left out. */
export function readExtras(): Phrase[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(extrasStorageKey) ?? "[]");
    return Array.isArray(value) ? value.filter(isExtra).map((entry) => ({ ...entry, uses: [], fetched: true })).slice(0, maxExtras) : [];
  } catch {
    return [];
  }
}

export function writeExtras(items: readonly Phrase[]) {
  try {
    localStorage.setItem(extrasStorageKey, JSON.stringify(items.slice(0, maxExtras).map(({ id, kind, category, swedish, words }) => ({ id, kind, category, swedish, words }))));
  } catch {
    // Blocked or full storage: what was fetched is lost when the page is left.
  }
}

/** A fetched item (the server gives Swedish and the four names) as one to keep. */
export function extraFrom(kind: PhraseKind, category: PhraseCategory, item: { swedish: string; words: Record<WordLanguage, string> }): Phrase {
  return { id: `${kind === "word" ? "w" : "p"}:${textKey(item.swedish)}`, kind, category, swedish: item.swedish, words: { ...item.words }, uses: [], fetched: true };
}

/** What is already had, for the AI not to give again: the Swedish text of every item and of every card's word, at most `max`, shortest last. */
export function knownTexts(items: readonly Phrase[], cardWords: readonly string[], max = 200): string[] {
  const seen = new Set<string>();
  const texts: string[] = [];
  for (const text of [...items.map((item) => item.swedish), ...cardWords]) {
    const key = textKey(text);
    if (key === "" || seen.has(key) || /[\r\n]/.test(text) || [...text].length > 140) continue;
    seen.add(key);
    texts.push(text);
  }
  // The newest are the ones most likely to come again, so a long list keeps its end.
  return texts.slice(-max);
}

/** The starter set and what was fetched together, a fetched item never doubling one already there. */
export function allItems(extras: readonly Phrase[]): Phrase[] {
  const seen = new Set(starterItems.map((item) => item.id));
  return [...starterItems, ...extras.filter((item) => !seen.has(item.id) && seen.add(item.id))];
}

// Practising ------------------------------------------------------------------------------------------------------

export type ItemFilter = { kind: PhraseKind | null; category: PhraseCategory | null };

export function filterItems(items: readonly Phrase[], filter: ItemFilter): Phrase[] {
  return items.filter((item) => (filter.kind === null || item.kind === filter.kind) && (filter.category === null || item.category === filter.category));
}

/** The categories that have an item, in the order of phraseCategories. */
export function categoriesIn(items: readonly Phrase[]): PhraseCategory[] {
  const present = new Set(items.map((item) => item.category));
  return phraseCategories.map((entry) => entry.id).filter((id) => present.has(id));
}

/** The items as rows to practise in `language` (an item with no text there is left out); no photo, so the Swedish text is the front. */
export function phraseRows(items: readonly Phrase[], language: WordLanguage): WordRow[] {
  const rows: WordRow[] = [];
  for (const item of items) {
    const word = textIn(item, language);
    if (word === null) continue;
    rows.push({ key: `${language}:${item.id}`, cardId: "", cardTitle: categoryLabel(item.category), language, word, swedish: item.swedish, box: null, hasPhoto: false, phrase: item.kind === "phrase" });
  }
  return rows;
}

/** The text in `language`, or `null`. */
export const textIn = (item: Phrase, language: WordLanguage): string | null => wordIn(item, language);

/**
 * A phrase that has `swedish` (a word being practised) in it, to show as an example in `language`: one that names it in
 * `uses`, else one whose Swedish text has it as a whole word. `null` when there is none.
 */
export function exampleFor(swedish: string, items: readonly Phrase[], language: WordLanguage): Phrase | null {
  const word = textKey(swedish);
  if (word === "") return null;
  const phrases = items.filter((item) => item.kind === "phrase" && textIn(item, language) !== null);
  const named = phrases.find((item) => item.uses.includes(word));
  if (named) return named;
  const whole = new RegExp(`(^|[^\\p{L}])${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^\\p{L}]|$)`, "iu");
  return phrases.find((item) => whole.test(item.swedish)) ?? null;
}


// What the person marks ------------------------------------------------------------------------------------------------

export const starsStorageKey = "livskoll-language-stars-v1";
export const maxStars = 1000;

/** The ids of the items the person starred ("det här vill jag lära mig först"); a broken copy gives none. */
export function readStars(): Set<string> {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(starsStorageKey) ?? "[]");
    return new Set(Array.isArray(value) ? value.filter((id): id is string => typeof id === "string").slice(0, maxStars) : []);
  } catch {
    return new Set();
  }
}

export function writeStars(stars: ReadonlySet<string>) {
  try {
    localStorage.setItem(starsStorageKey, JSON.stringify([...stars].slice(0, maxStars)));
  } catch {
    // Blocked or full storage: the stars are lost when the page is left.
  }
}

/** The items with the starred ones first, each group in the order it had. */
export function starredFirst<T extends { id: string }>(items: readonly T[], stars: ReadonlySet<string>): T[] {
  return [...items.filter((item) => stars.has(item.id)), ...items.filter((item) => !stars.has(item.id))];
}

/** The fetched items that are not in `drop`, for "Rensa": what the app brought with it is never in `extras`. */
export function withoutExtras(extras: readonly Phrase[], drop: ReadonlySet<string>): Phrase[] {
  return extras.filter((item) => !drop.has(item.id));
}

/** The counts to ask for. */
export const fetchCounts = [5, 10, 20] as const;
