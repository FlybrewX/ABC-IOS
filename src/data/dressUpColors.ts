export const DRESS_UP_COLORS = [
  { id: 'red', name: 'Red', hex: '#E94248' },
  { id: 'blue', name: 'Blue', hex: '#2878DF' },
  { id: 'yellow', name: 'Yellow', hex: '#FFD43B' },
  { id: 'green', name: 'Green', hex: '#27A861' },
  { id: 'orange', name: 'Orange', hex: '#FF8A25' },
  { id: 'purple', name: 'Purple', hex: '#8853C7' },
  { id: 'pink', name: 'Pink', hex: '#F17DB3' },
  { id: 'brown', name: 'Brown', hex: '#925C38' },
  { id: 'black', name: 'Black', hex: '#303341' },
  { id: 'white', name: 'White', hex: '#FFFFFF' },
] as const;

export type DressUpColor = typeof DRESS_UP_COLORS[number];
export type DressUpCharacterId = 'boy' | 'girl';

export const DRESS_UP_ITEMS = [
  { id: 'tshirt', name: 'T-shirt', instruction: 'Drag a T-shirt onto your friend.' },
  { id: 'pants', name: 'Pants', instruction: 'Drag pants onto your friend.' },
  { id: 'socks', name: 'Socks', instruction: 'Drag socks onto your friend.' },
  { id: 'shoes', name: 'Shoes', instruction: 'Drag shoes onto your friend.' },
  { id: 'cap', name: 'Cap', instruction: 'Drag a cap onto your friend.' },
  { id: 'gloves', name: 'Gloves', instruction: 'Drag gloves onto your friend.' },
  { id: 'headphones', name: 'Headphones', instruction: 'Drag headphones onto your friend.' },
  { id: 'sunglasses', name: 'Sunglasses', instruction: 'Drag sunglasses onto your friend.' },
  { id: 'watch', name: 'Watch', instruction: 'Drag a watch onto your friend.' },
  { id: 'bag', name: 'Bag', instruction: 'Drag a bag onto your friend.' },
] as const;

export const GIRL_DRESS_UP_ITEMS = [
  DRESS_UP_ITEMS[0],
  { id: 'skirt', name: 'Skirt', instruction: 'Drag a skirt onto your friend.' },
  DRESS_UP_ITEMS[2],
  DRESS_UP_ITEMS[3],
  { id: 'hat', name: 'Hat', instruction: 'Drag a hat onto your friend.' },
  ...DRESS_UP_ITEMS.slice(5),
] as const;

export const getDressUpItems = (character: DressUpCharacterId) =>
  character === 'girl' ? GIRL_DRESS_UP_ITEMS : DRESS_UP_ITEMS;

export type DressUpItem = typeof DRESS_UP_ITEMS[number] | typeof GIRL_DRESS_UP_ITEMS[number];
export type DressUpItemId = DressUpItem['id'];
export type DressUpOutfit = Partial<Record<DressUpItemId, string>>;

export type DressUpRound = {
  item: DressUpItem;
  target: DressUpColor;
  choices: DressUpColor[];
};

const shuffle = <T,>(items: readonly T[]): T[] => {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
};

// Build one outfit in the requested order; all ten colors remain in the palette.
export const createDressUpRounds = (character: DressUpCharacterId = 'boy'): DressUpRound[] => {
  const colors = shuffle(DRESS_UP_COLORS);
  return getDressUpItems(character).map((item, index) => {
    const target = colors[index];
    return {
      item,
      target,
      choices: shuffle([
        target,
        ...shuffle(DRESS_UP_COLORS.filter(color => color.id !== target.id)).slice(0, 2),
      ]),
    };
  });
};
