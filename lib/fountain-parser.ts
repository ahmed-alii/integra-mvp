import { Fountain } from 'fountain-js';

interface FountainToken {
  type: string;
  text?: string;
  scene_number?: string;
  dual?: string;
  depth?: number;
}

interface FountainScript {
  title: string;
  html: {
    title_page: string;
    script: string;
  };
  tokens: FountainToken[];
}

export function parseFountain(fountainText: string): string {
  try {
    // Use fountain-js with tokens enabled (second parameter = true)
    const fountain = new Fountain();
    const parsed = fountain.parse(fountainText, true) as FountainScript;
    
    if (parsed && parsed.tokens && parsed.tokens.length > 0) {
      let screenplay = '';
      let lastType = '';
      
      parsed.tokens.forEach((token: FountainToken) => {
        if (!token.text) return;
        
        switch (token.type) {
          case 'scene_heading':
            screenplay += (screenplay ? '\n\n' : '') + token.text.toUpperCase() + '\n';
            break;
          case 'action':
            screenplay += (lastType === 'scene_heading' ? '\n' : '\n') + token.text + '\n';
            break;
          case 'character':
            screenplay += '\n' + token.text.toUpperCase() + '\n';
            break;
          case 'dialogue':
            screenplay += token.text + '\n';
            break;
          case 'parenthetical':
            screenplay += '(' + token.text + ')\n';
            break;
          case 'transition':
            screenplay += '\n' + token.text.toUpperCase() + '\n';
            break;
          case 'dialogue_begin':
          case 'dialogue_end':
          case 'dual_dialogue_begin':
          case 'dual_dialogue_end':
            // Skip structural tokens
            break;
          default:
            // Handle other token types
            if (token.text.trim()) {
              screenplay += token.text + '\n';
            }
            break;
        }
        
        lastType = token.type;
      });
      
      // Clean up the screenplay
      const cleanedScreenplay = screenplay
        .replace(/\n{3,}/g, '\n\n')
        .trim();
      
      if (cleanedScreenplay) {
        return cleanedScreenplay;
      }
    }
    
    // Fallback: simple fountain parsing
    return parseSimpleFountain(fountainText);
      
  } catch (error) {
    console.error('Error parsing Fountain text with fountain-js:', error);
    // Fallback to simple parsing
    return parseSimpleFountain(fountainText);
  }
}

function parseSimpleFountain(text: string): string {
  const lines = text.split('\n');
  let screenplay = '';
  
  for (let i = 0; i < lines.length; i++) {
    let line = lines[i].trim();
    
    if (!line) {
      screenplay += '\n';
      continue;
    }
    
    // Remove title page elements
    if (line.match(/^(Title|Author|Draft date|Contact):/i)) {
      continue;
    }
    
    // Scene headings (INT./EXT. or lines starting with .)
    if (line.match(/^(INT\.|EXT\.)/i) || line.startsWith('.')) {
      if (line.startsWith('.')) {
        line = line.substring(1).trim();
      }
      screenplay += '\n' + line.toUpperCase() + '\n\n';
    }
    // Character names (ALL CAPS, centered, or prefixed with @)
    else if (line.startsWith('@')) {
      screenplay += '\n' + line.substring(1).trim().toUpperCase() + '\n';
    }
    else if (line === line.toUpperCase() && line.length < 40 && !line.includes('.') && line.match(/^[A-Z\s']+$/)) {
      screenplay += '\n' + line + '\n';
    }
    // Parentheticals
    else if (line.startsWith('(') && line.endsWith(')')) {
      screenplay += line + '\n';
    }
    // Transitions (lines ending with TO:)
    else if (line.endsWith(' TO:') || line.match(/^(FADE IN|FADE OUT|CUT TO|DISSOLVE TO)/i)) {
      screenplay += '\n' + line.toUpperCase() + '\n\n';
    }
    // Notes (enclosed in [[ ]])
    else if (line.startsWith('[[') && line.endsWith(']]')) {
      // Skip notes in output
      continue;
    }
    // Action lines or dialogue
    else {
      screenplay += line + '\n';
    }
  }
  
  return screenplay
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function detectFountain(text: string): boolean {
  // Detect if text is in Fountain format
  const fountainPatterns = [
    /^FADE IN:/m,
    /^FADE OUT\./m,
    /^INT\./m,
    /^EXT\./m,
    /^\s*\=[^=]/m, // Synopses
    /^\s*\*[^*]/m, // Emphasis
    /^\s*_[^_]/m,  // Italics
    /^\s*\[\[/m,   // Notes
    /^\s*>/m,      // Transitions
    /^\s*@/m,      // Character names with @
  ];
  
  return fountainPatterns.some(pattern => pattern.test(text));
}
