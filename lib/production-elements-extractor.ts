// Production Elements Extractor
// Analyzes action lines and scene descriptions to extract production requirements

export interface ProductionElement {
  type: 'prop' | 'costume' | 'makeup' | 'vehicle' | 'special_effect' | 'set_decoration' | 'weapon' | 'food_drink' | 'technology' | 'animal' | 'weather' | 'sound_effect';
  item: string;
  description: string;
  sceneNumbers: number[];
  importance: 'essential' | 'important' | 'background';
  category?: string;
}

export interface ProductionBreakdown {
  props: ProductionElement[];
  costumes: ProductionElement[];
  makeup: ProductionElement[];
  vehicles: ProductionElement[];
  specialEffects: ProductionElement[];
  setDecorations: ProductionElement[];
  weapons: ProductionElement[];
  foodAndDrink: ProductionElement[];
  technology: ProductionElement[];
  animals: ProductionElement[];
  weather: ProductionElement[];
  soundEffects: ProductionElement[];
  totalElements: number;
}

// Keywords and patterns for different production elements
const PRODUCTION_PATTERNS = {
  props: {
    keywords: [
      'holds', 'grabs', 'picks up', 'puts down', 'carrying', 'clutching',
      'briefcase', 'suitcase', 'bag', 'purse', 'wallet', 'keys', 'phone',
      'laptop', 'computer', 'tablet', 'camera', 'book', 'newspaper',
      'bottle', 'glass', 'cup', 'plate', 'fork', 'knife', 'spoon',
      'pen', 'pencil', 'paper', 'document', 'file', 'envelope',
      'clock', 'watch', 'jewelry', 'ring', 'necklace', 'bracelet',
      'flashlight', 'torch', 'candle', 'match', 'lighter',
      'umbrella', 'hat', 'sunglasses', 'mask', 'helmet',
      'box', 'package', 'gift', 'present', 'flowers', 'roses'
    ],
    patterns: [
      /\b(holds?|grabs?|picks?\s+up|carrying|clutching)\s+(?:a|an|the)\s+([a-z]+)/gi,
      /\b(briefcase|suitcase|bag|purse|wallet|keys|phone|laptop|computer|tablet|camera|book|newspaper)\b/gi,
      /\b(bottle|glass|cup|plate|fork|knife|spoon|pen|pencil|paper|document|file)\b/gi
    ]
  },
  costumes: {
    keywords: [
      'wearing', 'dressed in', 'outfit', 'costume', 'uniform',
      'suit', 'dress', 'shirt', 'pants', 'jeans', 'jacket', 'coat',
      'shoes', 'boots', 'sneakers', 'heels', 'sandals',
      'tie', 'bow tie', 'scarf', 'gloves', 'mittens',
      'hat', 'cap', 'helmet', 'crown', 'wig',
      'gown', 'tuxedo', 'formal wear', 'evening wear',
      'scrubs', 'lab coat', 'apron', 'overalls'
    ],
    patterns: [
      /\b(wearing|dressed\s+in)\s+(?:a|an|the)?\s*([a-z\s]+?)(?:\.|,|\sand|\swith)/gi,
      /\b(suit|dress|shirt|pants|jeans|jacket|coat|shoes|boots|sneakers|heels)\b/gi,
      /\b(uniform|costume|outfit|gown|tuxedo|scrubs|lab\s+coat|apron|overalls)\b/gi
    ]
  },
  makeup: {
    keywords: [
      'makeup', 'blood', 'bruise', 'scar', 'wound', 'cut',
      'lipstick', 'mascara', 'foundation', 'powder',
      'painted', 'tattooed', 'tattoo', 'piercing',
      'aged', 'elderly', 'wrinkled', 'pale', 'flushed',
      'dirty', 'muddy', 'sweaty', 'tears', 'crying'
    ],
    patterns: [
      /\b(makeup|blood|bruise|scar|wound|cut|lipstick|mascara|foundation)\b/gi,
      /\b(painted|tattooed|tattoo|piercing|aged|elderly|wrinkled|pale|flushed)\b/gi,
      /\b(dirty|muddy|sweaty|tears|crying)\b/gi
    ]
  },
  vehicles: {
    keywords: [
      'car', 'truck', 'van', 'SUV', 'sedan', 'convertible',
      'motorcycle', 'bike', 'bicycle', 'scooter',
      'bus', 'taxi', 'limousine', 'ambulance', 'police car',
      'helicopter', 'plane', 'airplane', 'jet', 'aircraft',
      'boat', 'ship', 'yacht', 'ferry', 'submarine',
      'train', 'locomotive', 'subway', 'metro'
    ],
    patterns: [
      /\b(car|truck|van|SUV|sedan|convertible|motorcycle|bike|bicycle|scooter)\b/gi,
      /\b(bus|taxi|limousine|ambulance|police\s+car|helicopter|plane|airplane|jet)\b/gi,
      /\b(boat|ship|yacht|ferry|submarine|train|locomotive|subway|metro)\b/gi
    ]
  },
  specialEffects: {
    keywords: [
      'explosion', 'fire', 'smoke', 'fog', 'mist', 'steam',
      'lightning', 'thunder', 'rain', 'storm', 'wind',
      'snow', 'ice', 'frost', 'earthquake', 'tremor',
      'magic', 'supernatural', 'ghost', 'spirit', 'demon',
      'alien', 'monster', 'creature', 'beast',
      'transformation', 'morph', 'shapeshifter'
    ],
    patterns: [
      /\b(explosion|fire|smoke|fog|mist|steam|lightning|thunder|rain|storm|wind)\b/gi,
      /\b(snow|ice|frost|earthquake|tremor|magic|supernatural|ghost|spirit)\b/gi,
      /\b(alien|monster|creature|beast|transformation|morph|shapeshifter)\b/gi
    ]
  },
  weapons: {
    keywords: [
      'gun', 'pistol', 'rifle', 'shotgun', 'revolver',
      'knife', 'sword', 'blade', 'dagger', 'machete',
      'bow', 'arrow', 'crossbow', 'spear', 'javelin',
      'grenade', 'bomb', 'explosive', 'dynamite',
      'taser', 'stun gun', 'pepper spray', 'mace',
      'club', 'bat', 'stick', 'rod', 'whip'
    ],
    patterns: [
      /\b(gun|pistol|rifle|shotgun|revolver|knife|sword|blade|dagger|machete)\b/gi,
      /\b(bow|arrow|crossbow|spear|javelin|grenade|bomb|explosive|dynamite)\b/gi,
      /\b(taser|stun\s+gun|pepper\s+spray|mace|club|bat|stick|rod|whip)\b/gi
    ]
  },
  technology: {
    keywords: [
      'computer', 'laptop', 'tablet', 'smartphone', 'phone', 'iPhone',
      'monitor', 'screen', 'display', 'television', 'TV',
      'camera', 'video camera', 'recorder', 'microphone',
      'radio', 'walkie-talkie', 'headset', 'earpiece',
      'GPS', 'satellite', 'drone', 'robot', 'android'
    ],
    patterns: [
      /\b(computer|laptop|tablet|smartphone|phone|iPhone|monitor|screen|display)\b/gi,
      /\b(television|TV|camera|video\s+camera|recorder|microphone|radio)\b/gi,
      /\b(GPS|satellite|drone|robot|android|walkie-talkie|headset|earpiece)\b/gi
    ]
  },
  animals: {
    keywords: [
      'dog', 'cat', 'horse', 'bird', 'fish', 'snake',
      'lion', 'tiger', 'bear', 'wolf', 'eagle',
      'elephant', 'giraffe', 'zebra', 'monkey', 'ape',
      'rabbit', 'hamster', 'guinea pig', 'parrot',
      'shark', 'whale', 'dolphin', 'turtle'
    ],
    patterns: [
      /\b(dog|cat|horse|bird|fish|snake|lion|tiger|bear|wolf|eagle)\b/gi,
      /\b(elephant|giraffe|zebra|monkey|ape|rabbit|hamster|guinea\s+pig|parrot)\b/gi,
      /\b(shark|whale|dolphin|turtle)\b/gi
    ]
  },
  weather: {
    keywords: [
      'rain', 'raining', 'storm', 'stormy', 'thunder', 'lightning',
      'snow', 'snowing', 'blizzard', 'ice', 'icy', 'frost',
      'wind', 'windy', 'gust', 'breeze', 'hurricane', 'tornado',
      'fog', 'foggy', 'mist', 'misty', 'cloudy', 'overcast',
      'sunny', 'sunshine', 'bright', 'clear', 'hot', 'cold'
    ],
    patterns: [
      /\b(rain|raining|storm|stormy|thunder|lightning|snow|snowing|blizzard)\b/gi,
      /\b(ice|icy|frost|wind|windy|gust|breeze|hurricane|tornado|fog|foggy)\b/gi,
      /\b(mist|misty|cloudy|overcast|sunny|sunshine|bright|clear|hot|cold)\b/gi
    ]
  },
  soundEffects: {
    keywords: [
      'explosion', 'bang', 'crash', 'thud', 'slam', 'smash',
      'ring', 'buzz', 'beep', 'alarm', 'siren', 'horn',
      'footsteps', 'whisper', 'scream', 'shout', 'yell',
      'music', 'singing', 'humming', 'whistling',
      'engine', 'motor', 'roar', 'purr', 'hiss'
    ],
    patterns: [
      /\b(explosion|bang|crash|thud|slam|smash|ring|buzz|beep|alarm|siren)\b/gi,
      /\b(footsteps|whisper|scream|shout|yell|music|singing|humming|whistling)\b/gi,
      /\b(engine|motor|roar|purr|hiss|horn)\b/gi
    ]
  }
};

export function extractProductionElements(
  items: Array<{ type: string; text: string; lineNumber: number }>,
  scenes: Array<{ number: number; items: Array<{ type: string; text: string; lineNumber: number }> }>
): ProductionBreakdown {
  const elements: { [key: string]: ProductionElement[] } = {
    props: [],
    costumes: [],
    makeup: [],
    vehicles: [],
    specialEffects: [],
    setDecorations: [],
    weapons: [],
    foodAndDrink: [],
    technology: [],
    animals: [],
    weather: [],
    soundEffects: []
  };

  // Process each action line and scene description
  items.forEach((item) => {
    if (item.type === 'action' || item.type === 'scene_heading') {
      const text = item.text.toLowerCase();
      const sceneNumber = getSceneNumberForLine(item.lineNumber, scenes);

      // Extract elements for each category
      Object.entries(PRODUCTION_PATTERNS).forEach(([category, config]) => {
        const extractedItems = extractFromText(text, config.patterns, config.keywords);
        
        extractedItems.forEach((extractedItem) => {
          const importance = determineImportance(extractedItem, item.text);
          
          // Check if this element already exists
          const existingElement = elements[category].find(
            el => el.item.toLowerCase() === extractedItem.toLowerCase()
          );

          if (existingElement) {
            // Add scene number if not already present
            if (!existingElement.sceneNumbers.includes(sceneNumber)) {
              existingElement.sceneNumbers.push(sceneNumber);
            }
            // Update importance if higher
            if (importance === 'essential' || 
                (importance === 'important' && existingElement.importance === 'background')) {
              existingElement.importance = importance;
            }
          } else {
            // Create new element
            elements[category].push({
              type: category as any,
              item: extractedItem,
              description: item.text.trim(),
              sceneNumbers: [sceneNumber],
              importance,
              category: getCategoryForItem(extractedItem, category)
            });
          }
        });
      });
    }
  });

  // Sort elements by importance and frequency
  Object.keys(elements).forEach(category => {
    elements[category] = elements[category]
      .sort((a, b) => {
        // Sort by importance first, then by frequency
        const importanceOrder = { essential: 3, important: 2, background: 1 };
        if (importanceOrder[a.importance] !== importanceOrder[b.importance]) {
          return importanceOrder[b.importance] - importanceOrder[a.importance];
        }
        return b.sceneNumbers.length - a.sceneNumbers.length;
      });
  });

  const totalElements = Object.values(elements).reduce((sum, arr) => sum + arr.length, 0);

  return {
    props: elements.props,
    costumes: elements.costumes,
    makeup: elements.makeup,
    vehicles: elements.vehicles,
    specialEffects: elements.specialEffects,
    setDecorations: elements.setDecorations,
    weapons: elements.weapons,
    foodAndDrink: elements.foodAndDrink,
    technology: elements.technology,
    animals: elements.animals,
    weather: elements.weather,
    soundEffects: elements.soundEffects,
    totalElements
  };
}

function extractFromText(text: string, patterns: RegExp[], keywords: string[]): string[] {
  const found: Set<string> = new Set();

  // Use patterns to extract items
  patterns.forEach(pattern => {
    const matches = text.matchAll(pattern);
    for (const match of matches) {
      if (match[1] || match[2]) {
        const item = (match[2] || match[1]).trim();
        if (item && item.length > 2) {
          found.add(item);
        }
      }
    }
  });

  // Use keywords for direct matches
  keywords.forEach(keyword => {
    if (text.includes(keyword.toLowerCase())) {
      found.add(keyword);
    }
  });

  return Array.from(found);
}

function determineImportance(item: string, context: string): 'essential' | 'important' | 'background' {
  const contextLower = context.toLowerCase();
  
  // Essential: directly handled, used in action, or crucial to plot
  if (contextLower.includes('holds') || contextLower.includes('grabs') || 
      contextLower.includes('uses') || contextLower.includes('fires') ||
      contextLower.includes('wears') || contextLower.includes('carries')) {
    return 'essential';
  }
  
  // Important: mentioned in dialogue or clear scene description
  if (contextLower.includes('sees') || contextLower.includes('notices') ||
      contextLower.includes('looks at') || contextLower.includes('points to')) {
    return 'important';
  }
  
  // Background: mentioned in passing or set decoration
  return 'background';
}

function getCategoryForItem(item: string, type: string): string {
  const itemLower = item.toLowerCase();
  
  switch (type) {
    case 'props':
      if (['phone', 'laptop', 'computer', 'tablet'].some(tech => itemLower.includes(tech))) {
        return 'Electronics';
      }
      if (['gun', 'knife', 'weapon'].some(weapon => itemLower.includes(weapon))) {
        return 'Weapons';
      }
      if (['book', 'paper', 'document'].some(paper => itemLower.includes(paper))) {
        return 'Documents';
      }
      return 'General';
    
    case 'costumes':
      if (['suit', 'dress', 'formal'].some(formal => itemLower.includes(formal))) {
        return 'Formal Wear';
      }
      if (['uniform', 'scrubs', 'work'].some(work => itemLower.includes(work))) {
        return 'Work Attire';
      }
      return 'Casual Wear';
    
    case 'vehicles':
      if (['car', 'truck', 'van', 'SUV'].some(land => itemLower.includes(land))) {
        return 'Land Vehicles';
      }
      if (['plane', 'helicopter', 'jet'].some(air => itemLower.includes(air))) {
        return 'Aircraft';
      }
      if (['boat', 'ship', 'yacht'].some(water => itemLower.includes(water))) {
        return 'Watercraft';
      }
      return 'Other';
    
    default:
      return 'General';
  }
}

function getSceneNumberForLine(lineNumber: number, scenes: Array<{ number: number; items: Array<{ lineNumber: number }> }>): number {
  for (const scene of scenes) {
    const sceneLineNumbers = scene.items.map(item => item.lineNumber);
    const minLine = Math.min(...sceneLineNumbers);
    const maxLine = Math.max(...sceneLineNumbers);
    
    if (lineNumber >= minLine && lineNumber <= maxLine) {
      return scene.number;
    }
  }
  return 1; // Default to scene 1 if not found
}
