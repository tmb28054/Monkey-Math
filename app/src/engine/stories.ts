import { pick } from './rng';
import { Rng, StoryPart } from './types';

/**
 * Story templates for levels 7, 8, 12 and 13.
 *
 * Placeholders:
 *   {name} {friend}        two different characters
 *   {a} {b} {t} {d}        a bare number
 *   {a_item} {b_item} {t_item}   a number with the item noun, e.g. "3 bananas" or "1 banana"
 *   {a_group} {d_group}    a number with the group noun, e.g. "4 baskets"
 *   {item} {items}         the item noun, singular or plural
 *   {group} {groups}       the group noun, singular or plural
 *
 * Grammar rule: a count that can be 1 is only ever the object of a verb
 * ("Oban eats 1 banana"), never the subject ("1 bananas are"), so every
 * template reads correctly for any number.
 *
 * Values by kind:
 *   add: a + b      sub: a - b (a is the start)
 *   mul: a groups with b items in each (a is 2-9, so {a_group} is always plural)
 *   div: t items, split by d (d is 2-9 and t is at least 2)
 */

export type StoryKind = 'add' | 'sub' | 'mul' | 'div';

export interface StoryTemplate {
  text: string;
  item: [string, string];
  group?: [string, string];
}

function s(text: string, item: [string, string], group?: [string, string]): StoryTemplate {
  return group ? { text, item, group } : { text, item };
}

export const NAMES: readonly string[] = [
  'Oban', 'Coco', 'Bongo', 'Zuri', 'Kiki', 'Pip', 'Tumi', 'Lulu', 'Benny', 'Rosie',
  'Gus', 'Tilly', 'Ollie', 'Penny', 'Sami', 'Ruby', 'Jojo', 'Nala', 'Ziggy', 'Mango',
];

const ADD: StoryTemplate[] = [
  s('{name} picks {a_item} from a tree. Then {name} picks {b_item} more. How many {items} does {name} have now?', ['banana', 'bananas']),
  s('{name} has {a_item}. {friend} gives {name} {b_item}. How many {items} does {name} have in all?', ['coconut', 'coconuts']),
  s('{name} sees {a_item} on the river bank. Then {name} sees {b_item} hop out of the water. How many {items} does {name} see in all?', ['frog', 'frogs']),
  s('{name} finds {a_item} on the beach. Later, {name} finds {b_item} more. How many {items} did {name} find?', ['shell', 'shells']),
  s('{name} counts {a_item} in the sky. Then {name} counts {b_item} more. How many {items} did {name} count?', ['bird', 'birds']),
  s('{name} puts {a_item} in a basket. {friend} adds {b_item}. How many {items} are in the basket now?', ['mango', 'mangoes']),
  s('{name} has {a_item}. {name} gets {b_item} at a party. How many {items} does {name} have now?', ['balloon', 'balloons']),
  s('{name} draws {a_item}. Then {name} draws {b_item} more. How many {items} did {name} draw?', ['star', 'stars']),
  s('{name} stacks {a_item}. {friend} stacks {b_item} on top. How many {items} are in the stack?', ['block', 'blocks']),
  s('{name} sees {a_item} on one flower and {b_item} on another flower. How many {items} does {name} see?', ['butterfly', 'butterflies']),
  s('{name} eats {a_item} for breakfast and {b_item} for lunch. How many {items} did {name} eat?', ['grape', 'grapes']),
  s('{name} plants {a_item} in the morning and {b_item} in the afternoon. How many {items} did {name} plant?', ['seed', 'seeds']),
  s('{name} catches {a_item}. Then {name} catches {b_item} more. How many {items} did {name} catch?', ['fish', 'fish']),
  s('{name} has {a_item} in one hand and {b_item} in the other hand. How many {items} does {name} have?', ['pebble', 'pebbles']),
  s('{name} collects {a_item} on Monday and {b_item} on Tuesday. How many {items} did {name} collect?', ['leaf', 'leaves']),
  s('{name} paints {a_item} red and {b_item} blue. How many {items} did {name} paint?', ['rock', 'rocks']),
  s('{name} reads {a_item} this week and {b_item} next week. How many {items} will {name} read?', ['book', 'books']),
  s('{name} spots {a_item} in the pond. Then {name} spots {b_item} more. How many {items} did {name} spot?', ['duck', 'ducks']),
  s('{name} blows {a_item}. {friend} blows {b_item}. How many {items} did they blow?', ['bubble', 'bubbles']),
  s('{name} builds {a_item} in the sand. Then {name} builds {b_item} more. How many {items} did {name} build?', ['sand castle', 'sand castles']),
  s('{name} hears {a_item} in the jungle. Then {name} hears {b_item} more. How many {items} did {name} hear?', ['parrot', 'parrots']),
  s('{name} has {a_item}. {name} buys {b_item} at the market. How many {items} does {name} have now?', ['apple', 'apples']),
  s('{name} rolls {a_item} down a hill. {friend} rolls {b_item}. How many {items} rolled down the hill?', ['ball', 'balls']),
  s('{name} hangs {a_item} on one branch and {b_item} on another branch. How many {items} are hanging?', ['lantern', 'lanterns']),
  s('{name} picks {a_item}. {friend} picks {b_item}. How many {items} did they pick together?', ['flower', 'flowers']),
  s('{name} makes {a_item}. Then {name} makes {b_item} more. How many {items} did {name} make?', ['paper boat', 'paper boats']),
  s('{name} sees {a_item} in one tree and {b_item} in another tree. How many {items} does {name} see?', ['monkey', 'monkeys']),
  s('{name} gathers {a_item} for a nest. Then {name} gathers {b_item} more. How many {items} are in the nest?', ['twig', 'twigs']),
  s('{name} has {a_item}. {friend} shares {b_item} with {name}. How many {items} does {name} have now?', ['berry', 'berries']),
  s('{name} jumps over {a_item}, then over {b_item} more. How many {items} did {name} jump over?', ['puddle', 'puddles']),
  s('{name} counts {a_item} on the ground. Then {name} counts {b_item} on a log. How many {items} did {name} count?', ['ant', 'ants']),
  s('{name} washes {a_item}. {friend} washes {b_item}. How many {items} are clean now?', ['cup', 'cups']),
  s('{name} puts {a_item} on a plate. Then {name} adds {b_item}. How many {items} are on the plate?', ['cookie', 'cookies']),
  s('{name} finds {a_item} under a log and {b_item} under a rock. How many {items} did {name} find?', ['beetle', 'beetles']),
  s('{name} has {a_item} on a necklace. {name} adds {b_item}. How many {items} are on the necklace?', ['bead', 'beads']),
  s('{name} sees {a_item} at the water hole. Then {name} sees {b_item} arrive. How many {items} does {name} see?', ['elephant', 'elephants']),
  s('{name} kicks {a_item} into the net. Then {name} kicks {b_item} more. How many {items} went into the net?', ['ball', 'balls']),
  s('{name} lights {a_item} on a cake. {friend} lights {b_item} more. How many {items} are lit?', ['candle', 'candles']),
  s('{name} folds {a_item}. Then {name} folds {b_item} more. How many {items} did {name} fold?', ['towel', 'towels']),
  s('{name} rides past {a_item} and then past {b_item} more. How many {items} did {name} ride past?', ['palm tree', 'palm trees']),
  s('{name} puts {a_item} in a jar. Later {name} puts in {b_item} more. How many {items} are in the jar?', ['coin', 'coins']),
  s('{name} has {a_item}. {friend} brings {b_item}. How many {items} do they have together?', ['kite', 'kites']),
  s('{name} sees {a_item} on the left and {b_item} on the right. How many {items} does {name} see?', ['cloud', 'clouds']),
  s('{name} sticks {a_item} on a page. Then {name} sticks {b_item} more. How many {items} are on the page?', ['sticker', 'stickers']),
  s('{name} finds {a_item} in the grass. Then {friend} finds {b_item}. How many {items} did they find?', ['acorn', 'acorns']),
  s('{name} sings {a_item} in the morning and {b_item} at night. How many {items} did {name} sing?', ['song', 'songs']),
  s('{name} feeds {a_item} in the morning and {b_item} in the evening. How many {items} did {name} feed?', ['goat', 'goats']),
  s('{name} puts {a_item} on the table. {friend} puts {b_item} more on the table. How many {items} are on the table?', ['bowl', 'bowls']),
  s('{name} hops on {a_item}, then on {b_item} more. How many {items} did {name} hop on?', ['lily pad', 'lily pads']),
  s('{name} has {a_item}. {name} finds {b_item} more in the garden. How many {items} does {name} have now?', ['carrot', 'carrots']),
];

const SUB: StoryTemplate[] = [
  s('{name} has {a_item}. {name} eats {b_item}. How many {items} are left?', ['banana', 'bananas']),
  s('{name} picks {a_item}. {name} gives {b_item} to {friend}. How many {items} does {name} have left?', ['coconut', 'coconuts']),
  s('{name} sees {a_item} on a log. Then {name} sees {b_item} jump into the pond. How many {items} are still on the log?', ['frog', 'frogs']),
  s('{name} has {a_item}. The wind blows away {b_item}. How many {items} does {name} have now?', ['balloon', 'balloons']),
  s('{name} bakes {a_item}. {friend} eats {b_item}. How many {items} are left?', ['muffin', 'muffins']),
  s('{name} counts {a_item} in a tree. Then {name} watches {b_item} fly away. How many {items} are still in the tree?', ['bird', 'birds']),
  s('{name} has {a_item}. {name} drops {b_item} in the river. How many {items} does {name} have left?', ['pebble', 'pebbles']),
  s('{name} puts {a_item} in a bowl. {friend} takes {b_item}. How many {items} are in the bowl now?', ['grape', 'grapes']),
  s('{name} builds a tower with {a_item}. {name} takes off {b_item}. How many {items} are in the tower now?', ['block', 'blocks']),
  s('{name} has {a_item}. {name} uses {b_item} to make a card. How many {items} are left?', ['sticker', 'stickers']),
  s('{name} picks {a_item}. {name} puts {b_item} in a vase. How many {items} are not in the vase?', ['flower', 'flowers']),
  s('{name} sees {a_item} in the sky. Then {name} sees {b_item} float away. How many {items} are still in the sky?', ['cloud', 'clouds']),
  s('{name} has {a_item}. {name} spends {b_item} at the market. How many {items} does {name} have left?', ['coin', 'coins']),
  s('{name} catches {a_item}. {name} lets {b_item} go back in the water. How many {items} does {name} keep?', ['fish', 'fish']),
  s('{name} lights {a_item}. Then {name} blows out {b_item}. How many {items} are still lit?', ['candle', 'candles']),
  s('{name} reads a book with {a_item}. {name} has read {b_item}. How many {items} are left to read?', ['page', 'pages']),
  s('{name} sees {a_item} at the water hole. Then {name} sees {b_item} walk away. How many {items} are still at the water hole?', ['zebra', 'zebras']),
  s('{name} has {a_item}. {name} loses {b_item} in the grass. How many {items} does {name} have now?', ['marble', 'marbles']),
  s('{name} grows {a_item}. {name} picks {b_item}. How many {items} are still growing?', ['tomato', 'tomatoes']),
  s('{name} blows {a_item}. Then {name} sees {b_item} pop. How many {items} are left?', ['bubble', 'bubbles']),
  s('{name} has {a_item}. {name} shares {b_item} with {friend}. How many {items} does {name} have left?', ['cookie', 'cookies']),
  s('{name} sees {a_item} on a branch. Then {name} sees {b_item} crawl away. How many {items} are still on the branch?', ['caterpillar', 'caterpillars']),
  s('{name} brings {a_item} to the picnic. The group eats {b_item}. How many {items} are left?', ['sandwich', 'sandwiches']),
  s('{name} has {a_item}. {name} gives {b_item} to the goats. How many {items} does {name} have left?', ['carrot', 'carrots']),
  s('{name} draws {a_item}. Then {name} erases {b_item}. How many {items} are left?', ['star', 'stars']),
  s('{name} puts {a_item} on a shelf. {friend} borrows {b_item}. How many {items} are on the shelf now?', ['book', 'books']),
  s('{name} sees {a_item} in the pond. Then {name} sees {b_item} swim away. How many {items} are still in the pond?', ['duck', 'ducks']),
  s('{name} has {a_item}. {name} hands out {b_item} at the party. How many {items} does {name} have left?', ['party hat', 'party hats']),
  s('{name} counts {a_item} on the beach. A wave washes away {b_item}. How many {items} are still on the beach?', ['shell', 'shells']),
  s('{name} has {a_item}. {name} paints {b_item} green. How many {items} are not painted?', ['rock', 'rocks']),
  s('{name} sees {a_item} in the garden. Then {name} sees {b_item} fly off. How many {items} are still in the garden?', ['butterfly', 'butterflies']),
  s('{name} fills {a_item} with water. {friend} spills {b_item}. How many {items} are still full?', ['cup', 'cups']),
  s('{name} has {a_item} in a pack. {name} plays {b_item}. How many {items} are still in the pack?', ['card', 'cards']),
  s('{name} sees {a_item} on the hill. Then {name} sees {b_item} run down the hill. How many {items} are still on the hill?', ['goat', 'goats']),
  s('{name} has {a_item}. {name} puts {b_item} in the toy box. How many {items} are not in the toy box?', ['toy car', 'toy cars']),
  s('{name} picks {a_item}. {name} drops {b_item} on the way home. How many {items} does {name} bring home?', ['apple', 'apples']),
  s('{name} has {a_item} to deliver. {name} delivers {b_item}. How many {items} are left to deliver?', ['letter', 'letters']),
  s('{name} sees {a_item} in a nest. Then {name} sees {b_item} hatch. How many {items} have not hatched yet?', ['egg', 'eggs']),
  s('{name} makes {a_item}. The rain washes away {b_item}. How many {items} are left?', ['sand castle', 'sand castles']),
  s('{name} has {a_item}. {name} wears {b_item}. How many {items} are still in the drawer?', ['sock', 'socks']),
  s('{name} counts {a_item} in the night sky. Then clouds cover {b_item}. How many {items} can {name} still see?', ['star', 'stars']),
  s('{name} hangs {a_item}. The wind knocks down {b_item}. How many {items} are still hanging?', ['lantern', 'lanterns']),
  s('{name} has {a_item}. {name} gives {b_item} to the birds. How many {items} are left?', ['seed', 'seeds']),
  s('{name} sees {a_item} on the road. Then {name} sees {b_item} turn away. How many {items} are still on the road?', ['truck', 'trucks']),
  s('{name} has {a_item}. {name} pops {b_item}. How many {items} are left?', ['balloon', 'balloons']),
  s('{name} puts {a_item} on a plate. {name} eats {b_item}. How many {items} are left on the plate?', ['strawberry', 'strawberries']),
  s('{name} hears {a_item} singing. Then {name} hears {b_item} stop. How many {items} are still singing?', ['cricket', 'crickets']),
  s('{name} has {a_item}. {name} gives {b_item} to the class. How many {items} does {name} have left?', ['pencil', 'pencils']),
  s('{name} sees {a_item} in a field. Then {name} sees {b_item} go into the barn. How many {items} are still in the field?', ['sheep', 'sheep']),
  s('{name} has {a_item}. {name} plants {b_item}. How many {items} does {name} still have?', ['bulb', 'bulbs']),
];

const MUL: StoryTemplate[] = [
  s('{name} has {a_group}. Each {group} holds {b_item}. How many {items} does {name} have?', ['banana', 'bananas'], ['basket', 'baskets']),
  s('{name} sees {a_group}. Each {group} has {b_item}. How many {items} are there in all?', ['coconut', 'coconuts'], ['tree', 'trees']),
  s('{name} makes {a_group} with {b_item} in each. How many {items} did {name} use?', ['stone', 'stones'], ['pile', 'piles']),
  s('{name} buys {a_group}. Each {group} has {b_item} inside. How many {items} did {name} buy?', ['crayon', 'crayons'], ['box', 'boxes']),
  s('There are {a_group} in the pond. Each {group} has {b_item} sitting on it. How many {items} are there?', ['frog', 'frogs'], ['lily pad', 'lily pads']),
  s('{name} plants {a_group}. Each {group} has {b_item}. How many {items} did {name} plant?', ['seed', 'seeds'], ['row', 'rows']),
  s('{name} visits {a_group}. Each {group} has {b_item} inside. How many {items} did {name} see?', ['egg', 'eggs'], ['nest', 'nests']),
  s('{name} puts {b_item} on each of {a_group}. How many {items} did {name} use?', ['cookie', 'cookies'], ['plate', 'plates']),
  s('{name} has {a_group}. Each {group} has {b_item}. How many {items} are there?', ['marble', 'marbles'], ['bag', 'bags']),
  s('There are {a_group} at the picnic. {name} gives each {group} {b_item}. How many {items} did {name} give out?', ['sandwich', 'sandwiches'], ['friend', 'friends']),
  s('{name} counts {a_group}. Each {group} has {b_item}. How many {items} did {name} count?', ['petal', 'petals'], ['flower', 'flowers']),
  s('{name} fills {a_group} with {b_item} each. How many {items} did {name} use?', ['shell', 'shells'], ['jar', 'jars']),
  s('{name} sees {a_group}. Each {group} has {b_item}. How many {items} are there in all?', ['banana', 'bananas'], ['bunch', 'bunches']),
  s('{name} has {a_group}. Each {group} has {b_item}. How many {items} does {name} have?', ['sticker', 'stickers'], ['sheet', 'sheets']),
  s('{name} builds {a_group}. Each {group} uses {b_item}. How many {items} did {name} use?', ['block', 'blocks'], ['tower', 'towers']),
  s('{name} sees {a_group} swimming. Each {group} has {b_item}. How many {items} does {name} see?', ['duckling', 'ducklings'], ['family', 'families']),
  s('{name} reads {a_group}. Each {group} has {b_item}. How many {items} did {name} read?', ['page', 'pages'], ['book', 'books']),
  s('{name} packs {a_group}. Each {group} holds {b_item}. How many {items} did {name} pack?', ['apple', 'apples'], ['lunch box', 'lunch boxes']),
  s('There are {a_group} on the bus. Each {group} has {b_item}. How many {items} are on the bus?', ['child', 'children'], ['row', 'rows']),
  s('{name} draws {a_group}. Each {group} has {b_item}. How many {items} did {name} draw?', ['window', 'windows'], ['house', 'houses']),
  s('{name} sees {a_group} at the farm. Each {group} has {b_item}. How many {items} are there?', ['pig', 'pigs'], ['pen', 'pens']),
  s('{name} makes {a_group}. Each {group} has {b_item} on top. How many {items} did {name} use?', ['cherry', 'cherries'], ['cupcake', 'cupcakes']),
  s('{name} sets up {a_group}. Each {group} has {b_item}. How many {items} are there?', ['chair', 'chairs'], ['table', 'tables']),
  s('{name} looks at {a_group}. Each {group} has {b_item}. How many {items} are there?', ['fish', 'fish'], ['tank', 'tanks']),
  s('{name} hangs {a_group}. Each {group} has {b_item}. How many {items} are there?', ['lantern', 'lanterns'], ['string', 'strings']),
  s('{name} picks {a_group}. Each {group} has {b_item}. How many {items} are there?', ['pea', 'peas'], ['pod', 'pods']),
  s('{name} sees {a_group} in the sky. Each {group} has {b_item}. How many {items} does {name} see?', ['bird', 'birds'], ['flock', 'flocks']),
  s('{name} buys {a_group} at the market. Each {group} has {b_item}. How many {items} did {name} buy?', ['orange', 'oranges'], ['bag', 'bags']),
  s('{name} makes {a_group}. Each {group} has {b_item}. How many {items} did {name} use?', ['bead', 'beads'], ['necklace', 'necklaces']),
  s('There are {a_group} on the beach. Each {group} has {b_item}. How many {items} are there?', ['crab', 'crabs'], ['bucket', 'buckets']),
  s('{name} sees {a_group}. Each {group} has {b_item}. How many {items} are marching?', ['ant', 'ants'], ['line', 'lines']),
  s('{name} gives {a_group} {b_item} each. How many {items} did {name} give?', ['banana', 'bananas'], ['monkey', 'monkeys']),
  s('{name} opens {a_group}. Each {group} has {b_item}. How many {items} are there?', ['toy', 'toys'], ['box', 'boxes']),
  s('{name} plants {a_group}. Each {group} grows {b_item}. How many {items} grow in all?', ['berry', 'berries'], ['bush', 'bushes']),
  s('{name} has {a_group}. Each {group} holds {b_item}. How many {items} does {name} have?', ['pencil', 'pencils'], ['pencil case', 'pencil cases']),
  s('{name} fills {a_group}. Each {group} holds {b_item}. How many {items} are there?', ['grape', 'grapes'], ['bowl', 'bowls']),
  s('{name} sees {a_group}. Each {group} has {b_item} on board. How many {items} are there?', ['monkey', 'monkeys'], ['boat', 'boats']),
  s('{name} sets out {a_group}. {name} puts {b_item} in each {group}. How many {items} did {name} use?', ['flower', 'flowers'], ['vase', 'vases']),
  s('{name} sees {a_group} in a field. Each {group} has {b_item}. How many {items} are there?', ['pumpkin', 'pumpkins'], ['patch', 'patches']),
  s('{name} has {a_group}. Each {group} has {b_item}. How many {items} are there in all?', ['picture', 'pictures'], ['page', 'pages']),
  s('{name} walks past {a_group}. Each {group} has {b_item}. How many {items} did {name} see?', ['rose', 'roses'], ['garden', 'gardens']),
  s('{name} lines up {a_group}. Each {group} has {b_item}. How many {items} are there?', ['teddy bear', 'teddy bears'], ['row', 'rows']),
  s('{name} buys {a_group}. Each {group} has {b_item}. How many {items} did {name} buy?', ['egg', 'eggs'], ['carton', 'cartons']),
  s('{name} sees {a_group} in the river. Each {group} has {b_item}. How many {items} are there?', ['turtle', 'turtles'], ['log', 'logs']),
  s('{name} makes {a_group}. Each {group} has {b_item}. How many {items} did {name} use?', ['slice of cheese', 'slices of cheese'], ['sandwich', 'sandwiches']),
  s('{name} sees {a_group} at the party. Each {group} has {b_item}. How many {items} are there?', ['balloon', 'balloons'], ['table', 'tables']),
  s('{name} counts {a_group}. Each {group} has {b_item}. How many {items} are there?', ['leaf', 'leaves'], ['branch', 'branches']),
  s('{name} sorts {a_group}. Each {group} has {b_item}. How many {items} are there?', ['button', 'buttons'], ['pile', 'piles']),
  s('{name} packs {a_group} for a trip. Each {group} has {b_item}. How many {items} did {name} pack?', ['shirt', 'shirts'], ['bag', 'bags']),
  s('{name} sees {a_group}. Each {group} has {b_item} on it. How many {items} are there?', ['candle', 'candles'], ['cake', 'cakes']),
];

const DIV: StoryTemplate[] = [
  s('{name} has {t_item}. {name} shares them equally among {d_group}. How many {items} does each {group} get?', ['banana', 'bananas'], ['friend', 'friends']),
  s('{name} picks {t_item} and puts the same number in each of {d_group}. How many {items} go in each {group}?', ['coconut', 'coconuts'], ['basket', 'baskets']),
  s('{name} has {t_item} to share with {d_group}. Each {group} gets the same number. How many {items} does each {group} get?', ['cookie', 'cookies'], ['friend', 'friends']),
  s('{name} plants {t_item} in {d_group}. Each {group} gets the same number. How many {items} are in each {group}?', ['seed', 'seeds'], ['row', 'rows']),
  s('{name} puts {t_item} into {d_group} equally. How many {items} are in each {group}?', ['marble', 'marbles'], ['bag', 'bags']),
  s('{name} splits {t_item} equally between {d_group}. How many {items} does each {group} get?', ['grape', 'grapes'], ['bowl', 'bowls']),
  s('{name} gives {t_item} to {d_group}. Each {group} gets the same number. How many {items} does each {group} get?', ['carrot', 'carrots'], ['rabbit', 'rabbits']),
  s('{name} sets {t_item} on {d_group}, the same number on each. How many {items} are on each {group}?', ['cupcake', 'cupcakes'], ['plate', 'plates']),
  s('{name} hands out {t_item} to {d_group} equally. How many {items} does each {group} get?', ['sticker', 'stickers'], ['child', 'children']),
  s('{name} sorts {t_item} into {d_group} equally. How many {items} are in each {group}?', ['crayon', 'crayons'], ['box', 'boxes']),
  s('{name} has {t_item} and {d_group}. {name} puts the same number of {items} in each {group}. How many {items} are in each {group}?', ['flower', 'flowers'], ['vase', 'vases']),
  s('{name} feeds {t_item} to {d_group} equally. How many {items} does each {group} eat?', ['banana', 'bananas'], ['monkey', 'monkeys']),
  s('{name} shares {t_item} among {d_group} equally. How many {items} does each {group} get?', ['apple', 'apples'], ['horse', 'horses']),
  s('{name} packs {t_item} into {d_group} equally. How many {items} are in each {group}?', ['book', 'books'], ['box', 'boxes']),
  s('{name} sees {t_item} sitting on {d_group}, the same number on each. How many {items} are on each {group}?', ['bird', 'birds'], ['branch', 'branches']),
  s('{name} divides {t_item} equally into {d_group}. How many {items} are in each {group}?', ['bead', 'beads'], ['jar', 'jars']),
  s('{name} gives {t_item} to {d_group}, the same number to each. How many {items} does each {group} get?', ['balloon', 'balloons'], ['friend', 'friends']),
  s('{name} places {t_item} in {d_group} equally. How many {items} are in each {group}?', ['egg', 'eggs'], ['nest', 'nests']),
  s('{name} shares {t_item} with {d_group}, the same number each. How many {items} does each {group} get?', ['pencil', 'pencils'], ['student', 'students']),
  s('{name} spreads {t_item} across {d_group} evenly. How many {items} are on each {group}?', ['toy', 'toys'], ['shelf', 'shelves']),
  s('{name} has {t_item} and puts them in {d_group} equally. How many {items} are in each {group}?', ['coin', 'coins'], ['piggy bank', 'piggy banks']),
  s('{name} lines up {t_item} in {d_group} equally. How many {items} are in each {group}?', ['chair', 'chairs'], ['row', 'rows']),
  s('{name} shares {t_item} equally among {d_group}. How many {items} does each {group} get?', ['mango', 'mangoes'], ['elephant', 'elephants']),
  s('{name} puts {t_item} into {d_group}, the same number in each. How many {items} are in each {group}?', ['fish', 'fish'], ['tank', 'tanks']),
  s('{name} fills {d_group} with {t_item} equally. How many {items} are in each {group}?', ['shell', 'shells'], ['bucket', 'buckets']),
  s('{name} has {t_item}. {name} puts {d} in each {group}. How many {groups} does {name} fill?', ['banana', 'bananas'], ['basket', 'baskets']),
  s('{name} has {t_item}. Each {group} needs {d}. How many {groups} can {name} make?', ['bead', 'beads'], ['necklace', 'necklaces']),
  s('{name} picks {t_item} and ties them in bunches of {d}. How many {groups} are there?', ['flower', 'flowers'], ['bunch', 'bunches']),
  s('{name} has {t_item}. {name} puts {d} on each {group}. How many {groups} does {name} use?', ['cookie', 'cookies'], ['plate', 'plates']),
  s('{name} has {t_item}. Each {group} holds {d}. How many {groups} does {name} need?', ['egg', 'eggs'], ['carton', 'cartons']),
  s('{name} sees {t_item}. They sit in groups of {d}. How many {groups} are there?', ['bird', 'birds'], ['group', 'groups']),
  s('{name} has {t_item}. {name} stacks them in towers of {d}. How many {groups} does {name} build?', ['block', 'blocks'], ['tower', 'towers']),
  s('{name} has {t_item}. Each {group} gets {d}. How many {groups} can {name} feed?', ['carrot', 'carrots'], ['rabbit', 'rabbits']),
  s('{name} has {t_item}. {name} plants {d} in each {group}. How many {groups} does {name} plant?', ['seed', 'seeds'], ['row', 'rows']),
  s('{name} has {t_item}. Each {group} holds {d}. How many {groups} can {name} fill?', ['crayon', 'crayons'], ['box', 'boxes']),
  s('{name} has {t_item}. {name} makes piles of {d}. How many {groups} does {name} make?', ['leaf', 'leaves'], ['pile', 'piles']),
  s('{name} has {t_item}. Each {group} gets {d}. How many {groups} can share them?', ['sticker', 'stickers'], ['friend', 'friends']),
  s('{name} sees {t_item} walking in lines of {d}. How many {groups} are there?', ['ant', 'ants'], ['line', 'lines']),
  s('{name} has {t_item}. {name} puts {d} in each {group}. How many {groups} does {name} need?', ['marble', 'marbles'], ['bag', 'bags']),
  s('{name} has {t_item}. Each {group} holds {d}. How many {groups} does {name} fill?', ['book', 'books'], ['shelf', 'shelves']),
  s('{name} has {t_item}. {name} puts {d} on each {group}. How many {groups} get {items}?', ['candle', 'candles'], ['cake', 'cakes']),
  s('{name} has {t_item} to take across the river. Each {group} can carry {d}. How many {groups} are needed?', ['monkey', 'monkeys'], ['boat', 'boats']),
  s('{name} has {t_item}. {name} hangs {d} on each {group}. How many {groups} does {name} use?', ['lantern', 'lanterns'], ['string', 'strings']),
  s('{name} has {t_item}. {name} puts {d} in each {group}. How many {groups} does {name} fill?', ['grape', 'grapes'], ['bowl', 'bowls']),
  s('{name} has {t_item}. Each {group} needs {d}. How many {groups} can {name} make?', ['slice of bread', 'slices of bread'], ['sandwich', 'sandwiches']),
  s('{name} sees {t_item} on the farm. They are in pens of {d}. How many {groups} are there?', ['pig', 'pigs'], ['pen', 'pens']),
  s('{name} has {t_item}. {name} puts {d} in each {group}. How many {groups} does {name} fill?', ['coin', 'coins'], ['jar', 'jars']),
  s('{name} has {t_item}. Each {group} gets {d}. How many {groups} get a share?', ['orange', 'oranges'], ['friend', 'friends']),
  s('{name} counts {t_item} in groups of {d}. How many {groups} are there?', ['shell', 'shells'], ['group', 'groups']),
  s('{name} invites {t_item}. Each {group} seats {d}. How many {groups} does {name} need?', ['guest', 'guests'], ['table', 'tables']),
];

export const STORIES: Record<StoryKind, readonly StoryTemplate[]> = {
  add: ADD,
  sub: SUB,
  mul: MUL,
  div: DIV,
};

function counted(n: number, forms: [string, string]): string {
  return `${n} ${n === 1 ? forms[0] : forms[1]}`;
}

const PLACEHOLDER = /\{(\w+)\}/g;

/**
 * Fill a template. Numbers become their own parts so the app can highlight them.
 * @throws Error when the template uses a placeholder that has no value.
 */
export function renderStory(
  template: StoryTemplate,
  values: Record<string, number>,
  name: string,
  friend: string,
): StoryPart[] {
  const parts: StoryPart[] = [];
  const push = (text: string, number: boolean) => {
    const last = parts[parts.length - 1];
    if (last && !last.number && !number) {
      last.text += text;
    } else if (text) {
      parts.push({ text, number });
    }
  };
  const group = template.group ?? ['group', 'groups'];
  let index = 0;
  for (const match of template.text.matchAll(PLACEHOLDER)) {
    push(template.text.slice(index, match.index), false);
    index = (match.index as number) + match[0].length;
    const key = match[1] as string;
    const [base, suffix] = key.split('_') as [string, string | undefined];
    if (key === 'name') {
      push(name, false);
    } else if (key === 'friend') {
      push(friend, false);
    } else if (key === 'item' || key === 'items') {
      push(key === 'item' ? template.item[0] : template.item[1], false);
    } else if (key === 'group' || key === 'groups') {
      push(key === 'group' ? group[0] : group[1], false);
    } else if (values[base] !== undefined) {
      const n = values[base] as number;
      if (suffix === 'item' || suffix === 'group') {
        const forms = suffix === 'item' ? template.item : group;
        const [count, ...noun] = counted(n, forms).split(' ');
        push(count as string, true);
        push(` ${noun.join(' ')}`, false);
      } else if (suffix === undefined) {
        push(String(n), true);
      } else {
        throw new Error(`Unknown placeholder {${key}}`);
      }
    } else {
      throw new Error(`Unknown placeholder {${key}}`);
    }
  }
  push(template.text.slice(index), false);
  return parts;
}

export function storyText(parts: StoryPart[]): string {
  return parts.map((p) => p.text).join('');
}

/** Two different character names. */
export function pickNames(rng: Rng): [string, string] {
  const name = pick(rng, NAMES);
  const friend = pick(
    rng,
    NAMES.filter((n) => n !== name),
  );
  return [name, friend];
}
