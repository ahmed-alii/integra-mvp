import { NextResponse } from 'next/server';
import { parseFDX } from '@/lib/fdx-parser';
import { parseFountain, detectFountain } from '@/lib/fountain-parser';
import { saveScreenplayImport } from '@/lib/screenplay-service';

interface ScreenplayItem {
  type: 'scene_heading' | 'action' | 'character' | 'dialogue' | 'parenthetical' | 'transition' | 'shot';
  text: string;
  lineNumber: number;
}

interface Character {
  name: string;
  lineCount: number;
  scenes: number[];
}

interface Scene {
  number: number;
  heading: string;
  location: string;
  timeOfDay: string;
  items: ScreenplayItem[];
  characters: string[];
}

interface Location {
  name: string;
  type: 'INT' | 'EXT' | 'UNKNOWN';
  sceneCount: number;
  scenes: number[];
}

interface ParsedScreenplay {
  items: ScreenplayItem[];
  scenes: Scene[];
  characters: Character[];
  locations: Location[];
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

function parseScreenplay(text: string): ParsedScreenplay {
  const lines = text.split('\n').map(line => line.trim()).filter(line => line.length > 0);
  const items: ScreenplayItem[] = [];
  const scenes: Scene[] = [];
  const charactersMap = new Map<string, Character>();
  const locationsMap = new Map<string, Location>();
  
  let currentScene: Scene | null = null;
  let sceneNumber = 0;

  lines.forEach((line, index) => {
    const lineNumber = index + 1;
    let item: ScreenplayItem;

    // Scene heading detection (INT./EXT. or FADE IN/OUT, etc.)
    if (isSceneHeading(line)) {
      // Save previous scene
      if (currentScene) {
        scenes.push(currentScene);
      }

      sceneNumber++;
      const { location, timeOfDay, type } = parseSceneHeading(line);
      
      currentScene = {
        number: sceneNumber,
        heading: line,
        location,
        timeOfDay,
        items: [],
        characters: []
      };

      // Track location
      if (!locationsMap.has(location)) {
        locationsMap.set(location, {
          name: location,
          type: type as 'INT' | 'EXT' | 'UNKNOWN',
          sceneCount: 0,
          scenes: []
        });
      }
      const locationData = locationsMap.get(location)!;
      locationData.sceneCount++;
      locationData.scenes.push(sceneNumber);

      item = {
        type: 'scene_heading',
        text: line,
        lineNumber
      };
    }
    // Character name detection (ALL CAPS, usually short)
    else if (isCharacterName(line)) {
      const characterName = cleanCharacterName(line);
      
      // Track character
      if (!charactersMap.has(characterName)) {
        charactersMap.set(characterName, {
          name: characterName,
          lineCount: 0,
          scenes: []
        });
      }
      const character = charactersMap.get(characterName)!;
      character.lineCount++;
      
      if (currentScene && !character.scenes.includes(currentScene.number)) {
        character.scenes.push(currentScene.number);
      }
      
      if (currentScene && !currentScene.characters.includes(characterName)) {
        currentScene.characters.push(characterName);
      }

      item = {
        type: 'character',
        text: line,
        lineNumber
      };
    }
    // Parenthetical detection
    else if (isParenthetical(line)) {
      item = {
        type: 'parenthetical',
        text: line,
        lineNumber
      };
    }
    // Transition detection
    else if (isTransition(line)) {
      item = {
        type: 'transition',
        text: line,
        lineNumber
      };
    }
    // Shot detection
    else if (isShot(line)) {
      item = {
        type: 'shot',
        text: line,
        lineNumber
      };
    }
    // Dialogue (follows character name)
    else if (items.length > 0 && items[items.length - 1].type === 'character') {
      item = {
        type: 'dialogue',
        text: line,
        lineNumber
      };
    }
    // Action line (default)
    else {
      item = {
        type: 'action',
        text: line,
        lineNumber
      };
    }

    items.push(item);
    if (currentScene) {
      currentScene.items.push(item);
    }
  });

  // Add the last scene
  if (currentScene) {
    scenes.push(currentScene);
  }

  const characters = Array.from(charactersMap.values());
  const locations = Array.from(locationsMap.values());

  // Calculate additional stats
  const dialogueLines = items.filter(item => item.type === 'dialogue').length;
  const actionLines = items.filter(item => item.type === 'action').length;
  const wordCount = text.split(/\s+/).length;
  const estimatedPages = Math.ceil(wordCount / 250); // Rough estimate: 250 words per page

  return {
    items,
    scenes,
    characters,
    locations,
    stats: {
      totalLines: items.length,
      totalScenes: scenes.length,
      totalCharacters: characters.length,
      totalLocations: locations.length,
      totalDialogueLines: dialogueLines,
      totalActionLines: actionLines
    },
    metadata: {
      parseMethod: 'text-analysis',
      wordCount,
      estimatedPages
    }
  };
}

// Helper functions for screenplay element detection
function isSceneHeading(line: string): boolean {
  const upperLine = line.toUpperCase();
  return (
    /^(INT\.|EXT\.|INTERIOR|EXTERIOR)/.test(upperLine) ||
    /^(FADE IN|FADE OUT|CUT TO|DISSOLVE TO)/.test(upperLine) ||
    /^\d+\s+(INT\.|EXT\.)/.test(upperLine)
  );
}

function parseSceneHeading(line: string): { location: string, timeOfDay: string, type: string } {
  const upperLine = line.toUpperCase();
  let type = 'UNKNOWN';
  let location = '';
  let timeOfDay = '';

  if (upperLine.startsWith('INT.')) {
    type = 'INT';
    const rest = line.substring(4).trim();
    const parts = rest.split(' - ');
    location = parts[0] || rest;
    timeOfDay = parts[1] || '';
  } else if (upperLine.startsWith('EXT.')) {
    type = 'EXT';
    const rest = line.substring(4).trim();
    const parts = rest.split(' - ');
    location = parts[0] || rest;
    timeOfDay = parts[1] || '';
  } else {
    location = line;
  }

  return { location: location.trim(), timeOfDay: timeOfDay.trim(), type };
}

function isCharacterName(line: string): boolean {
  // Character names are typically:
  // - All uppercase
  // - Relatively short (under 30 characters)
  // - Not scene headings or transitions
  // - May have (V.O.) or (O.S.) suffixes
  
  if (line.length > 30) return false;
  if (isSceneHeading(line)) return false;
  if (isTransition(line)) return false;
  
  // Remove common character suffixes
  const cleanLine = line.replace(/\s*\((V\.O\.|O\.S\.|CONT'D)\)/gi, '');
  
  return cleanLine === cleanLine.toUpperCase() && /^[A-Z\s'.]+$/.test(cleanLine);
}

function cleanCharacterName(line: string): string {
  return line.replace(/\s*\((V\.O\.|O\.S\.|CONT'D)\)/gi, '').trim();
}

function isParenthetical(line: string): boolean {
  return line.startsWith('(') && line.endsWith(')');
}

function isTransition(line: string): boolean {
  const upperLine = line.toUpperCase();
  return (
    upperLine.endsWith(' TO:') ||
    /^(CUT TO|FADE TO|DISSOLVE TO|SMASH CUT TO):?$/.test(upperLine) ||
    /^(FADE IN|FADE OUT):?$/.test(upperLine)
  );
}

function isShot(line: string): boolean {
  const upperLine = line.toUpperCase();
  return (
    /^(CLOSE UP|MEDIUM SHOT|WIDE SHOT|EXTREME CLOSE UP|ESTABLISHING SHOT)/.test(upperLine) ||
    /^(POV|INSERT|ANGLE ON)/.test(upperLine)
  );
}

function extractTitleFromFirstLines(text: string): string | null {
  // Try to extract title from the first few lines of text input
  const lines = text.split('\n').map(line => line.trim()).filter(line => line.length > 0);
  
  for (const line of lines.slice(0, 5)) {
    // Skip common screenplay elements
    if (isSceneHeading(line) || isTransition(line)) continue;
    
    // If it's all caps and reasonable length, might be a title
    if (line === line.toUpperCase() && line.length > 3 && line.length < 50) {
      return line;
    }
  }
  
  return null;
}

export async function POST(request: Request) {
  try {
    const contentType = request.headers.get('content-type') || '';
    let text = '';
    let parseMethod = 'text-analysis';
    let file: File | null = null;

    if (contentType.includes('multipart/form-data')) {
      // Handle file upload
      const formData = await request.formData();
      file = formData.get('file') as File;
      
      if (!file) {
        return NextResponse.json(
          { error: 'No file uploaded' },
          { status: 400 }
        );
      }

      if (file.size === 0) {
        return NextResponse.json(
          { error: 'Uploaded file is empty' },
          { status: 400 }
        );
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      const fileName = file.name.toLowerCase();

      if (buffer.length === 0) {
        return NextResponse.json(
          { error: 'Failed to read file contents' },
          { status: 400 }
        );
      }

      console.log(`Processing file: ${fileName}, size: ${buffer.length} bytes`);

      if (fileName.endsWith('.fdx')) {
        // Parse FDX file
        console.log('Parsing FDX file...');
        const fdxContent = buffer.toString('utf-8');
        text = await parseFDX(fdxContent);
        parseMethod = 'fdx-parser';
        console.log('FDX parsing completed');
      } else if (fileName.endsWith('.txt') || fileName.endsWith('.fountain')) {
        // Parse plain text or fountain file
        console.log('Parsing text/fountain file...');
        const textContent = buffer.toString('utf-8');
        
        // Check if it's fountain format
        if (detectFountain(textContent)) {
          try {
            text = parseFountain(textContent);
            parseMethod = 'fountain-parser';
          } catch (fountainError) {
            console.warn('Fountain parsing failed, using raw text:', fountainError);
            text = textContent;
            parseMethod = 'text-analysis';
          }
        } else {
          text = textContent;
          parseMethod = 'text-analysis';
        }
        console.log('Text parsing completed');
      } else {
        return NextResponse.json(
          { error: 'Unsupported file format. Please upload .fdx, .txt, or .fountain files.' },
          { status: 400 }
        );
      }
    } else {
      // Handle JSON text input
      const body = await request.json();
      text = body.text;
      
      if (!text || typeof text !== 'string') {
        return NextResponse.json(
          { error: 'Text is required and must be a string' },
          { status: 400 }
        );
      }
      
      // If text input looks like Fountain format, parse it
      if (detectFountain(text)) {
        try {
          text = parseFountain(text);
          parseMethod = 'fountain-parser';
        } catch (fountainError) {
          console.warn('Fountain parsing failed, using raw text:', fountainError);
          // Continue with raw text if Fountain parsing fails
        }
      }
    }

    const parsed = parseScreenplay(text);
    // Update the metadata with the actual parse method
    parsed.metadata.parseMethod = parseMethod;
    
    // Save to database for both file uploads and text input
    let savedImport = null;
    try {
      if (contentType.includes('multipart/form-data') && file) {
        // File upload case
        savedImport = await saveScreenplayImport({
          fileName: file.name,
          fileSize: file.size,
          originalText: text,
          parsedData: parsed,
        });
        console.log('Screenplay saved to database with ID:', savedImport.id);
      } else {
        // Text input case - generate a filename and save
        const timestamp = new Date().toISOString().slice(0, 19).replace(/[:.]/g, '-');
        const fileName = `text-input-${timestamp}.txt`;
        const fileSize = Buffer.byteLength(text, 'utf8');
        
        savedImport = await saveScreenplayImport({
          fileName,
          fileSize,
          originalText: text,
          parsedData: parsed,
          title: extractTitleFromFirstLines(text),
        });
        console.log('Text input screenplay saved to database with ID:', savedImport.id);
      }
    } catch (saveError) {
      console.error('Failed to save to database:', saveError);
      // Continue without saving to database - don't fail the parse
    }
    
    return NextResponse.json({
      ...parsed,
      savedImportId: savedImport?.id || null
    });
  } catch (error) {
    console.error('Error parsing screenplay:', error);
    return NextResponse.json(
      { error: 'Failed to parse screenplay' },
      { status: 500 }
    );
  }
}
