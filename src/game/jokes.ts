export const JOKE_LAUGH_MS = 3200; // how long they laugh at the end
/** how long a line stays on: a long one is read for longer */
export const jokeLineMs = (text: string): number => Math.max(2400, 1800 + 65 * text.length);

// 100 short jokes for the guests who tell one another a joke in the queue (the surprise "joke"). Each joke is a list of lines said in turns:
// the even lines (0, 2, 4) are the teller's, the odd ones (1, 3) the listener's. A question joke is: setup, "Go on...", punchline;
// a knock-knock joke goes on for five lines. Collected from the open "official joke API" joke collection.
export const JOKES: string[][] = [
    ["What do you call a belt made out of watches?", "Go on...", "A waist of time."],
    ["Why can't bicycles stand on their own?", "Hmm, what?", "They are two tired"],
    ["What do you call a laughing motorcycle?", "Tell me!", "A Yamahahahaha."],
    ["I'm reading a book about anti-gravity...", "Go on...", "It's impossible to put down"],
    ["Want to hear a joke about a piece of paper?", "Hmm, what?", "Never mind...it's tearable"],
    ["If you boil a clown...", "Tell me!", "Do you get a laughing stock?"],
    ["Don't look at the eclipse through a colander.", "Go on...", "You'll strain your eyes."],
    ["What do you call a cow with no legs?", "Hmm, what?", "Ground beef!"],
    ["What do you call sad coffee?", "Tell me!", "Despresso."],
    ["Why did the butcher work extra hours at the shop?", "Go on...", "To make ends meat."],
    ["What do you give to a lemon in need?", "Hmm, what?", "Lemonaid."],
    ["Did you hear about the bread factory burning down?", "Tell me!", "They say the business is toast."],
    ["Did you hear about the guy who invented Lifesavers?", "Go on...", "They say he made a mint."],
    ["Do you know where you can get chicken broth in bulk?", "Hmm, what?", "The stock market."],
    ["Have you ever heard of a music group called Cellophane?", "Tell me!", "They mostly wrap."],
    ["How are false teeth like stars?", "Go on...", "They come out at night!"],
    ["How can you tell a vampire has a cold?", "Hmm, what?", "They start coffin."],
    ["How did the hipster burn the roof of his mouth?", "Tell me!", "He ate the pizza before it was cool."],
    ["How do hens stay fit?", "Go on...", "They always egg-cercise!"],
    ["How do the trees get on the internet?", "Hmm, what?", "They log on."],
    ["How do you fix a broken pizza?", "Tell me!", "With tomato paste."],
    ["How many tickles does it take to tickle an octopus?", "Go on...", "Ten-tickles!"],
    ["Want to hear my pizza joke?", "Hmm, what?", "Never mind, it's too cheesy."],
    ["What did one nut say as he chased another nut?", "Tell me!", "I'm a cashew!"],
    ["What did one snowman say to the other snow man?", "Go on...", "Do you smell carrot?"],
    ["What did the digital clock say to the grandfather clock?", "Hmm, what?", "Look, no hands!"],
    ["What did the Dorito farmer say to the other Dorito farmer?", "Tell me!", "Cool Ranch!"],
    ["What did the mountain climber name his son?", "Go on...", "Cliff."],
    ["What did the ocean say to the beach?", "Hmm, what?", "Thanks for all the sediment."],
    ["Why don't you find hippopotamuses hiding in trees?", "Tell me!", "They're really good at it."],
    ["What did the Zen Buddist say to the hotdog vendor?", "Go on...", "Make me one with everything."],
    ["What do you call a boomerang that won't come back?", "Hmm, what?", "A stick."],
    ["What do you call a careful wolf?", "Tell me!", "Aware wolf."],
    ["What do you call a dad that has fallen through the ice?", "Go on...", "A Popsicle."],
    ["what do you call a dog that can do magic tricks?", "Hmm, what?", "a labracadabrador"],
    ["What do you call a fake noodle?", "Tell me!", "An impasta."],
    ["What do you call a pig that knows karate?", "Go on...", "A pork chop!"],
    ["What do you call a sheep with no legs?", "Hmm, what?", "A cloud."],
    ["What do you get when you cross a bee and a sheep?", "Tell me!", "A bah-humbug."],
    ["What do you get when you cross a rabbit with a water hose?", "Go on...", "Hare spray."],
    ["What is a tornado's favorite game to play?", "Hmm, what?", "Twister!"],
    ["What is a vampire's favorite fruit?", "Tell me!", "A blood orange."],
    ["What kind of bagel can fly?", "Go on...", "A plain bagel."],
    ["What kind of pants do ghosts wear?", "Hmm, what?", "Boo jeans."],
    ["What time did the man go to the dentist?", "Tell me!", "Tooth hurt-y."],
    ["What's the best thing about elevator jokes?", "Go on...", "They work on so many levels."],
    ["What's the worst part about being a cross-eyed teacher?", "Hmm, what?", "They can't control their pupils."],
    ["When does a joke become a dad joke?", "Tell me!", "When it becomes apparent."],
    ["Why are fish easy to weigh?", "Go on...", "Because they have their own scales."],
    ["Why are fish so smart?", "Hmm, what?", "Because they live in schools!"],
    ["Why are ghosts bad liars?", "Tell me!", "Because you can see right through them!"],
    ["Why are graveyards so noisy?", "Go on...", "Because of all the coffin."],
    ["Why are skeletons so calm?", "Hmm, what?", "Because nothing gets under their skin."],
    ["Why did Dracula lie in the wrong coffin?", "Tell me!", "He made a grave mistake."],
    ["Why did the barber win the race?", "Go on...", "He took a short cut."],
    ["Why did the belt go to prison?", "Hmm, what?", "He held up a pair of pants!"],
    ["Why did the chicken get a penalty?", "Tell me!", "For fowl play."],
    ["Why did the coffee file a police report?", "Go on...", "It got mugged."],
    ["Why did the kid cross the playground?", "Hmm, what?", "To get to the other slide."],
    ["Why did the man put his money in the freezer?", "Tell me!", "He wanted cold hard cash!"],
    ["Why did the melons plan a big wedding?", "Go on...", "Because they cantaloupe!"],
    ["Why did the octopus beat the shark in a fight?", "Hmm, what?", "Because it was well armed."],
    ["Why did the scarecrow win an award?", "Tell me!", "Because he was outstanding in his field."],
    ["Why did the tomato blush?", "Go on...", "Because it saw the salad dressing."],
    ["Why did the tree go to the dentist?", "Hmm, what?", "It needed a root canal."],
    ["Why didn't the orange win the race?", "Tell me!", "It ran out of juice."],
    ["Why didn't the skeleton cross the road?", "Go on...", "Because he had no guts."],
    ["Why do bears have hairy coats?", "Hmm, what?", "Fur protection."],
    ["Why do bees hum?", "Tell me!", "Because they don't know the words."],
    ["Why do choirs keep buckets handy?", "Go on...", "So they can carry their tune"],
    ["Why do ducks make great detectives?", "Hmm, what?", "They always quack the case."],
    ["Why do mathematicians hate the U.S.?", "Tell me!", "Because it's indivisible."],
    ["Why do pirates not know the alphabet?", "Go on...", "They always get stuck at \"C\"."],
    ["Why do pumpkins sit on people's porches?", "Hmm, what?", "They have no hands to knock on the door."],
    ["Why do you never see elephants hiding in trees?", "Tell me!", "Because they're so good at it."],
    ["Why does a Moon-rock taste better than an Earth-rock?", "Go on...", "Because it's a little meteor."],
    ["Why does Superman get invited to dinners?", "Hmm, what?", "Because he is a Supperhero."],
    ["Why does Waldo only wear stripes?", "Tell me!", "Because he doesn't want to be spotted."],
    ["What do you call a bee that can't make up its mind?", "Go on...", "A maybe."],
    ["What kind of music do welders like?", "Hmm, what?", "Heavy metal."],
    ["What do you call a suspicious looking laptop?", "Tell me!", "Asus"],
    ["How do you make the number one disappear?", "Go on...", "Add the letter G and it's \"gone\"!"],
    ["Why did the kid throw the watch out the window?", "Hmm, what?", "So time would fly."],
    ["Did you hear about the Viking who was reincarnated?", "Tell me!", "He was Bjorn again"],
    ["Why didn't the skeleton go for prom?", "Go on...", "Because it had nobody."],
    ["You see, mountains aren't just funny.", "Hmm, what?", "They are hill areas."],
    ["What do elves post on Social Media?", "Tell me!", "Elf-ies."],
    ["Why are football stadiums so cool?", "Go on...", "Because every seat has a fan in it."],
    ["Why did the math book look sad?", "Hmm, what?", "Because it had too many problems."],
    ["What's a computer's favorite snack?", "Tell me!", "Microchips."],
    ["What did the janitor say when he jumped out of the closet?", "Go on...", "Supplies!"],
    ["What did one ocean say to the other ocean?", "Hmm, what?", "Nothing, they just waved."],
    ["Why don't scientists trust atoms?", "Tell me!", "Because they make up everything."],
    ["Why don't skeletons fight each other?", "Go on...", "They don't have the guts."],
    ["What do you call a thieving alligator?", "Hmm, what?", "A crookodile!"],
    ["Knock knock!", "Who's there?", "A broken pencil.", "A broken pencil who?", "Never mind. It's pointless."],
    ["Knock knock!", "Who's there?", "Cows go.", "Cows go who?", "No, cows go moo."],
    ["Knock knock!", "Who's there?", "Little old lady.", "Little old lady who?", "I didn't know you could yodel!"],
    ["Knock knock!", "Who's there?", "Opportunity.", "That is impossible. Opportunity doesn't come knocking twice!"],
    ["Knock knock!", "Who's there?", "Hatch.", "Hatch who?", "Bless you!"]
];

// 20 ordinary little talks for neighbours in the queue (the surprise "chat"): "hello, neighbour", a compliment, the weather. Short, a few lines said
// in turns like a joke (the even lines are the first one's, the odd ones the other's), and no laughing at the end: they just nod and go on waiting.
export const CHATS: string[][] = [
    ["Hello, neighbour!", "Oh, hello! How are you?", "Can't complain. And you?", "Same here, thanks."],
    ["Good to see you!", "You too! It's been ages."],
    ["Is the lift always this slow?", "Always. You get used to it.", "I'd rather not."],
    ["Nice coat!", "Thank you, it's new.", "It suits you."],
    ["How is the family?", "All well, thanks!", "Say hello from me."],
    ["Is this the queue for the lift?", "It is.", "Good, I thought so."],
    ["Did you hear the noise last night?", "Upstairs again?", "Who else."],
    ["Lovely weather today.", "Yes, finally!"],
    ["Which floor are you on?", "The fourth. And you?", "The second. So we are neighbours!", "Small world."],
    ["Have a nice day!", "You too, take care!"],
    ["Is that your dog I hear at night?", "Sorry, he sings when I am out.", "Honestly, he has a nice voice."],
    ["Did you get my parcel by mistake?", "A big brown box? Yes!", "I'll come by later."],
    ["Are you moving out?", "No, just a new sofa.", "Ah, the stairs will be fun."],
    ["Cold today, isn't it?", "Freezing. Tea weather.", "Tea weather, exactly."],
    ["Your plants look great!", "Thanks, I talk to them.", "Maybe I should too."],
    ["Long day?", "Endless. And you?", "Same. Almost home, though."],
    ["Is it Monday already?", "Feels like it every day.", "Don't say that."],
    ["Are you going to the meeting about the roof?", "Of course not.", "Me neither. See you there."],
    ["Smells good from your flat!", "Soup. Come by on Sunday!", "I will, thank you!"],
    ["Mind the step, it's wet.", "Thanks, I almost slipped!", "Happens to everybody."]
];

/** the dialogs of the queue: the jokes first, then the ordinary talks (an index past the jokes is a talk) */
export const dialog = (idx: number): string[] => (idx < JOKES.length ? JOKES[idx] : CHATS[(idx - JOKES.length) % CHATS.length]);
export const isChat = (idx: number): boolean => idx >= JOKES.length;
export const CHAT_END_MS = 1500; // after the last word of a talk: a moment of silence, and they go back to waiting

/** how long the whole dialog takes: every line has its time, then the laughter (a joke) or a moment of silence (a talk) */
export const jokeTotalMs = (idx: number): number => dialog(idx).reduce((t, l) => t + jokeLineMs(l), 0) + (isChat(idx) ? CHAT_END_MS : JOKE_LAUGH_MS);

/** where the joke is after `elapsed` ms: which line is being said (k), or the laughter at the end */
export const jokeStage = (idx: number, elapsed: number): { k: number; laugh: boolean } => {
    const lines = dialog(idx);
    let t = 0;
    for (let k = 0; k < lines.length; k++) {
        t += jokeLineMs(lines[k]);
        if (elapsed < t) {
            return { k, laugh: false };
        }
    }
    return { k: lines.length, laugh: true };
};

/** the line this person says right now (undefined: nothing, or they are laughing) */
export const jokeLine = (p: { jokeMs: number; jokeTotal: number; jokeIdx: number; jokeRole: number }): string | undefined => {
    if (p.jokeMs <= 0) {
        return undefined;
    }
    const { k, laugh } = jokeStage(p.jokeIdx, p.jokeTotal - p.jokeMs);
    return !laugh && k % 2 === p.jokeRole ? dialog(p.jokeIdx)[k] : undefined;
};
