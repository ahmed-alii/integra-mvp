import { prisma } from './prisma';
import { ItemType, LocationType, ProductionElementType, ImportanceLevel } from '@prisma/client';
import { extractProductionElements } from './production-elements-extractor';

interface ParsedScreenplay {
  items: Array<{
    type: 'scene_heading' | 'action' | 'character' | 'dialogue' | 'parenthetical' | 'transition' | 'shot';
    text: string;
    lineNumber: number;
  }>;
  scenes: Array<{
    number: number;
    heading: string;
    location: string;
    timeOfDay: string;
    items: Array<{
      type: 'scene_heading' | 'action' | 'character' | 'dialogue' | 'parenthetical' | 'transition' | 'shot';
      text: string;
      lineNumber: number;
    }>;
    characters: string[];
  }>;
  characters: Array<{
    name: string;
    lineCount: number;
    scenes: number[];
  }>;
  locations: Array<{
    name: string;
    type: 'INT' | 'EXT' | 'UNKNOWN';
    sceneCount: number;
    scenes: number[];
  }>;
  stats: {
    totalLines: number;
    totalScenes: number;
    totalCharacters: number;
    totalLocations: number;
    totalDialogueLines: number;
    totalActionLines: number;
  };
  metadata: {
    parseMethod: string;
    wordCount: number;
    estimatedPages: number;
  };
}

interface SaveScreenplayParams {
  fileName: string;
  fileSize: number;
  originalText: string;
  parsedData: ParsedScreenplay;
  title?: string;
}

export async function saveScreenplayImport({
  fileName,
  fileSize,
  originalText,
  parsedData,
  title
}: SaveScreenplayParams) {
  try {
    // Create the main screenplay import record
    const screenplayImport = await prisma.screenplayImport.create({
      data: {
        fileName,
        fileSize,
        parseMethod: parsedData.metadata.parseMethod,
        title: title || extractTitleFromText(originalText),
        wordCount: parsedData.metadata.wordCount,
        estimatedPages: parsedData.metadata.estimatedPages,
        originalText,
        totalLines: parsedData.stats.totalLines,
        totalScenes: parsedData.stats.totalScenes,
        totalCharacters: parsedData.stats.totalCharacters,
        totalLocations: parsedData.stats.totalLocations,
        totalDialogueLines: parsedData.stats.totalDialogueLines,
        totalActionLines: parsedData.stats.totalActionLines,
      }
    });

    // Save scenes
    const sceneCreatePromises = parsedData.scenes.map(scene => 
      prisma.scene.create({
        data: {
          number: scene.number,
          heading: scene.heading,
          location: scene.location,
          timeOfDay: scene.timeOfDay || null,
          characters: scene.characters,
          screenplayId: screenplayImport.id,
        }
      })
    );
    const savedScenes = await Promise.all(sceneCreatePromises);

    // Save characters with enhanced analysis
    const characterCreatePromises = parsedData.characters.map(character => {
      const totalWords = calculateCharacterWords(character.name, parsedData.items);
      const firstAppearance = character.scenes.length > 0 ? Math.min(...character.scenes) : null;
      const lastAppearance = character.scenes.length > 0 ? Math.max(...character.scenes) : null;

      return prisma.character.create({
        data: {
          name: character.name,
          lineCount: character.lineCount,
          scenes: character.scenes,
          firstAppearance,
          lastAppearance,
          totalWords,
          screenplayId: screenplayImport.id,
        }
      });
    });
    const savedCharacters = await Promise.all(characterCreatePromises);

    // Save locations
    const locationCreatePromises = parsedData.locations.map(location =>
      prisma.location.create({
        data: {
          name: location.name,
          type: location.type as LocationType,
          sceneCount: location.sceneCount,
          scenes: location.scenes,
          screenplayId: screenplayImport.id,
        }
      })
    );
    const savedLocations = await Promise.all(locationCreatePromises);

    // Save screenplay items with relationships
    const itemCreatePromises = parsedData.items.map(item => {
      // Find the scene this item belongs to
      const scene = savedScenes.find(s => 
        item.lineNumber >= getSceneStartLine(s.number, parsedData.scenes) &&
        item.lineNumber <= getSceneEndLine(s.number, parsedData.scenes)
      );

      // Find the character if this is dialogue
      const character = item.type === 'dialogue' ? 
        savedCharacters.find(c => isItemForCharacter(item, c.name, parsedData.items)) : 
        null;

      return prisma.screenplayItem.create({
        data: {
          type: item.type as ItemType,
          text: item.text,
          lineNumber: item.lineNumber,
          wordCount: item.text.split(/\s+/).length,
          duration: estimateReadingTime(item.text, item.type as ItemType),
          screenplayId: screenplayImport.id,
          sceneId: scene?.id || null,
          characterId: character?.id || null,
        }
      });
    });
    await Promise.all(itemCreatePromises);

    // Extract and save production elements
    const productionBreakdown = extractProductionElements(parsedData.items, parsedData.scenes);
    const productionElementPromises = Object.entries(productionBreakdown).map(([category, elements]) => {
      if (category === 'totalElements') return Promise.resolve();
      
      return Promise.all(
        (elements as any[]).map((element: any) =>
          prisma.productionElement.create({
            data: {
              type: element.type as ProductionElementType,
              item: element.item,
              description: element.description,
              sceneNumbers: element.sceneNumbers,
              importance: element.importance as ImportanceLevel,
              category: element.category,
              screenplayId: screenplayImport.id,
            }
          })
        )
      );
    });
    await Promise.all(productionElementPromises);

    // Create initial analytics record
    await createInitialAnalytics(screenplayImport.id, parsedData);

    return screenplayImport;
  } catch (error) {
    console.error('Error saving screenplay import:', error);
    throw new Error('Failed to save screenplay data to database');
  }
}

// Helper functions
function extractTitleFromText(text: string): string | null {
  // Try to extract title from common screenplay formats
  const titleMatch = text.match(/^Title:\s*(.+)$/m) || 
                     text.match(/^(.+)\n.*by/im) ||
                     text.match(/^\s*([A-Z\s]{3,30})\s*$/m);
  
  return titleMatch ? titleMatch[1].trim() : null;
}

function calculateCharacterWords(characterName: string, items: any[]): number {
  return items
    .filter(item => item.type === 'dialogue')
    .filter(item => {
      // Find the character name line before this dialogue
      const charIndex = items.findIndex(i => i === item) - 1;
      return charIndex >= 0 && 
             items[charIndex].type === 'character' && 
             items[charIndex].text.toUpperCase().includes(characterName.toUpperCase());
    })
    .reduce((total, item) => total + item.text.split(/\s+/).length, 0);
}

function getSceneStartLine(sceneNumber: number, scenes: any[]): number {
  const scene = scenes.find(s => s.number === sceneNumber);
  return scene?.items[0]?.lineNumber || 0;
}

function getSceneEndLine(sceneNumber: number, scenes: any[]): number {
  const scene = scenes.find(s => s.number === sceneNumber);
  const items = scene?.items || [];
  return items.length > 0 ? items[items.length - 1].lineNumber : 999999;
}

function isItemForCharacter(item: any, characterName: string, allItems: any[]): boolean {
  const itemIndex = allItems.findIndex(i => i === item);
  if (itemIndex <= 0) return false;
  
  const previousItem = allItems[itemIndex - 1];
  return previousItem.type === 'character' && 
         previousItem.text.toUpperCase().includes(characterName.toUpperCase());
}

function estimateReadingTime(text: string, type: ItemType): number {
  // Estimate reading time in seconds based on type
  const words = text.split(/\s+/).length;
  
  switch (type) {
    case 'dialogue':
      return words * 0.5; // 2 words per second for dialogue
    case 'action':
      return words * 0.3; // Faster for action descriptions
    case 'scene_heading':
      return words * 0.2; // Quick scene headings
    default:
      return words * 0.4; // Default rate
  }
}

async function createInitialAnalytics(screenplayId: string, parsedData: ParsedScreenplay) {
  const dialogueToActionRatio = parsedData.stats.totalDialogueLines / Math.max(parsedData.stats.totalActionLines, 1);
  const averageSceneLength = parsedData.stats.totalLines / Math.max(parsedData.stats.totalScenes, 1);
  
  // Find the character with the most lines (likely protagonist)
  const protagonistName = parsedData.characters.length > 0 ? 
    parsedData.characters.reduce((prev, current) => 
      prev.lineCount > current.lineCount ? prev : current
    ).name : null;

  // Character distribution
  const totalCharacterLines = parsedData.characters.reduce((sum, char) => sum + char.lineCount, 0);
  const characterDistribution = parsedData.characters.reduce((dist: any, char) => {
    dist[char.name] = totalCharacterLines > 0 ? (char.lineCount / totalCharacterLines) * 100 : 0;
    return dist;
  }, {});

  await prisma.screenplayAnalytics.create({
    data: {
      screenplayId,
      averageSceneLength,
      dialogueToActionRatio,
      characterDistribution,
      protagonistName,
      readingTime: Math.ceil(parsedData.metadata.wordCount / 200), // 200 words per minute
      estimatedRuntime: Math.ceil(parsedData.metadata.estimatedPages * 1.2), // ~1.2 minutes per page
      complexityScore: calculateComplexityScore(parsedData),
      actBreaks: [], // To be calculated later with more sophisticated analysis
    }
  });
}

function calculateComplexityScore(parsedData: ParsedScreenplay): number {
  // Simple complexity scoring algorithm
  let score = 0;
  
  // Factor in number of characters
  score += Math.min(parsedData.stats.totalCharacters * 2, 20);
  
  // Factor in number of locations
  score += Math.min(parsedData.stats.totalLocations * 1.5, 15);
  
  // Factor in dialogue to action ratio
  const ratio = parsedData.stats.totalDialogueLines / Math.max(parsedData.stats.totalActionLines, 1);
  score += Math.min(ratio * 10, 25);
  
  // Factor in scene count
  score += Math.min(parsedData.stats.totalScenes * 0.5, 15);
  
  // Factor in word count
  score += Math.min(parsedData.metadata.wordCount / 1000, 25);
  
  return Math.min(Math.round(score), 100);
}

// Query functions for analytics
export async function getScreenplayAnalytics(screenplayId: string) {
  return await prisma.screenplayAnalytics.findUnique({
    where: { screenplayId }
  });
}

export async function getAllScreenplayImports() {
  return await prisma.screenplayImport.findMany({
    include: {
      _count: {
        select: {
          scenes: true,
          characters: true,
          locations: true,
          items: true
        }
      }
    },
    orderBy: { createdAt: 'desc' }
  });
}

export async function getScreenplayWithDetails(id: string) {
  return await prisma.screenplayImport.findUnique({
    where: { id },
    include: {
      scenes: {
        orderBy: { number: 'asc' }
      },
      characters: {
        orderBy: { lineCount: 'desc' }
      },
      locations: {
        orderBy: { sceneCount: 'desc' }
      },
      items: {
        orderBy: { lineNumber: 'asc' }
      },
      productionElements: {
        orderBy: [
          { importance: 'desc' },
          { type: 'asc' }
        ]
      }
    }
  });
}
