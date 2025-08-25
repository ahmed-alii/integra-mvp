import { parseString } from 'xml2js';

interface FDXParagraph {
  $: {
    Type: string;
    Number?: string;
  };
  Text?: Array<string | { _: string; $?: any }>;
  SceneProperties?: any[];
}

interface FDXContent {
  Paragraph: FDXParagraph[];
}

interface FDXDocument {
  FinalDraft: {
    Content: FDXContent[];
  };
}

export async function parseFDX(fdxContent: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const options = {
      explicitArray: false,
      mergeAttrs: true,
      normalize: true,
      trim: true
    };

    parseString(fdxContent, options, (err, result: any) => {
      if (err) {
        reject(new Error('Failed to parse FDX file: ' + err.message));
        return;
      }

      try {
        if (!result.FinalDraft || !result.FinalDraft.Content) {
          reject(new Error('Invalid FDX file structure'));
          return;
        }

        const content = Array.isArray(result.FinalDraft.Content) 
          ? result.FinalDraft.Content[0] 
          : result.FinalDraft.Content;
          
        const paragraphs = Array.isArray(content.Paragraph) 
          ? content.Paragraph 
          : [content.Paragraph];
        
        let screenplay = '';
        let lastType = '';
        
        paragraphs.forEach((paragraph: any) => {
          if (!paragraph || !paragraph.Type) return;
          
          const type = paragraph.Type;
          let text = '';
          
          // Extract text from the paragraph
          if (paragraph.Text) {
            const textArray = Array.isArray(paragraph.Text) ? paragraph.Text : [paragraph.Text];
            text = textArray.map((textItem: any) => {
              if (typeof textItem === 'string') {
                return textItem;
              } else if (textItem && typeof textItem === 'object') {
                // Handle text with attributes
                if (textItem._) {
                  return textItem._;
                } else if (textItem['#text']) {
                  return textItem['#text'];
                } else if (typeof textItem === 'object' && !textItem.TagNumber) {
                  // Sometimes text is just an object with the content
                  return Object.values(textItem).join('');
                }
              }
              return '';
            }).join('').trim();
          }
          
          if (!text) return;
          
          // Clean the text
          text = text.replace(/\s+/g, ' ').trim();
          
          // Format based on paragraph type with proper spacing
          switch (type) {
            case 'Scene Heading':
              screenplay += (screenplay ? '\n\n' : '') + text.toUpperCase() + '\n';
              break;
            case 'Action':
              screenplay += (lastType === 'Scene Heading' ? '\n' : '\n') + text + '\n';
              break;
            case 'Character':
              screenplay += '\n' + text.toUpperCase() + '\n';
              break;
            case 'Dialogue':
              screenplay += text + '\n';
              break;
            case 'Parenthetical':
              screenplay += '(' + text + ')\n';
              break;
            case 'Transition':
              screenplay += '\n' + text.toUpperCase() + '\n';
              break;
            case 'Shot':
              screenplay += '\n' + text.toUpperCase() + '\n';
              break;
            default:
              // Handle other types as action
              screenplay += text + '\n';
              break;
          }
          
          lastType = type;
        });
        
        // Clean up the final screenplay
        screenplay = screenplay
          .replace(/\n{3,}/g, '\n\n')
          .trim();
        
        resolve(screenplay);
      } catch (parseError) {
        reject(new Error('Failed to process FDX content: ' + parseError));
      }
    });
  });
}
