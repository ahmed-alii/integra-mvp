'use client';

import React, { useState, useRef } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Badge } from './ui/badge';
import { Textarea } from './ui/textarea';
import { Skeleton } from './ui/skeleton';
import { Input } from './ui/input';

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
  savedImportId?: string | null;
}

const sampleScreenplay = `FADE IN:

EXT. COFFEE SHOP - DAY

A bustling coffee shop on a busy street corner. People rush by with their morning coffee.

SARAH (25), a determined journalist, sits at a corner table with her laptop open. She's frantically typing.

SARAH
(into phone)
I need more time on this story. The sources aren't talking yet.

EDITOR (V.O.)
You have until noon, Sarah. That's final.

Sarah hangs up, frustrated. She notices ALEX (28), a mysterious stranger at the next table, watching her.

ALEX
Rough morning?

SARAH
(suspicious)
Do I know you?

ALEX
Not yet. But I have information about the story you're working on.

Sarah's eyes widen with interest.

CUT TO:

INT. COFFEE SHOP - CONTINUOUS

Alex slides a manila envelope across the table.

ALEX (CONT'D)
Everything you need is in there. But once you open it, there's no going back.

SARAH
(hesitant)
What's the catch?

ALEX
(standing up)
Meet me at the pier at midnight if you want the rest.

Alex walks away, leaving Sarah staring at the envelope.

FADE OUT.`;

export default function ScreenplayParser() {
  const [script, setScript] = useState(sampleScreenplay);
  const [parsedData, setParsedData] = useState<ParsedScreenplay | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [inputMode, setInputMode] = useState<'text' | 'file'>('text');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleParse = async () => {
    if (inputMode === 'text' && !script.trim()) {
      setError('Please enter a screenplay script to parse');
      return;
    }
    
    if (inputMode === 'file' && !uploadedFile) {
      setError('Please select a file to upload');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      let response;
      
      if (inputMode === 'file' && uploadedFile) {
        // Handle file upload
        const formData = new FormData();
        formData.append('file', uploadedFile);
        
        response = await fetch('/api/parse-screenplay', {
          method: 'POST',
          body: formData,
        });
      } else {
        // Handle text input
        response = await fetch('/api/parse-screenplay', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ text: script }),
        });
      }

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to parse screenplay');
      }

      const data = await response.json();
      setParsedData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      setParsedData(null);
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploadedFile(file);
      setError(null);
    }
  };

  const handleInputModeChange = (mode: 'text' | 'file') => {
    setInputMode(mode);
    setError(null);
    setParsedData(null);
    if (mode === 'text') {
      setUploadedFile(null);
    } else {
      setScript('');
    }
  };

  const getItemTypeColor = (type: string) => {
    switch (type) {
      case 'scene_heading': return 'bg-blue-100 text-blue-800';
      case 'character': return 'bg-green-100 text-green-800';
      case 'dialogue': return 'bg-yellow-100 text-yellow-800';
      case 'action': return 'bg-gray-100 text-gray-800';
      case 'parenthetical': return 'bg-purple-100 text-purple-800';
      case 'transition': return 'bg-red-100 text-red-800';
      case 'shot': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getLocationTypeColor = (type: string) => {
    switch (type) {
      case 'INT': return 'bg-blue-100 text-blue-800';
      case 'EXT': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Screenplay Parser</CardTitle>
          <CardDescription>
            Upload a screenplay file (.fdx, .txt, or .fountain) or paste your script text to extract scenes, characters, locations, and dialogue.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Input Mode Toggle */}
          <div className="flex gap-2 mb-4">
            <Button
              variant={inputMode === 'text' ? 'default' : 'outline'}
              onClick={() => handleInputModeChange('text')}
              disabled={loading}
            >
              Text Input
            </Button>
            <Button
              variant={inputMode === 'file' ? 'default' : 'outline'}
              onClick={() => handleInputModeChange('file')}
              disabled={loading}
            >
              File Upload
            </Button>
          </div>

          {inputMode === 'text' ? (
            <div>
              <label htmlFor="script" className="block text-sm font-medium mb-2">
                Screenplay Script
              </label>
              <Textarea
                id="script"
                placeholder="Paste your screenplay here..."
                value={script}
                onChange={(e) => setScript(e.target.value)}
                className="min-h-[300px] font-mono text-sm"
              />
            </div>
          ) : (
            <div>
              <label htmlFor="file" className="block text-sm font-medium mb-2">
                Upload Screenplay File (.fdx, .txt, or .fountain)
              </label>
              <Input
                ref={fileInputRef}
                id="file"
                type="file"
                accept=".fdx,.txt,.fountain"
                onChange={handleFileChange}
                className="mb-2"
              />
              {uploadedFile && (
                <p className="text-sm text-gray-600">
                  Selected: {uploadedFile.name} ({(uploadedFile.size / 1024).toFixed(1)} KB)
                </p>
              )}
            </div>
          )}
          
          <div className="flex gap-2">
            <Button onClick={handleParse} disabled={loading}>
              {loading ? 'Parsing...' : 'Parse Screenplay'}
            </Button>
            {inputMode === 'text' && (
              <>
                <Button 
                  variant="outline" 
                  onClick={() => setScript(sampleScreenplay)}
                  disabled={loading}
                >
                  Load Sample
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => setScript('')}
                  disabled={loading}
                >
                  Clear
                </Button>
              </>
            )}
            {inputMode === 'file' && uploadedFile && (
              <Button 
                variant="outline" 
                onClick={() => {
                  setUploadedFile(null);
                  if (fileInputRef.current) {
                    fileInputRef.current.value = '';
                  }
                }}
                disabled={loading}
              >
                Clear File
              </Button>
            )}
          </div>

          {error && (
            <div className="p-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-md">
              {error}
            </div>
          )}
        </CardContent>
      </Card>

      {loading && (
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-64" />
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          </CardContent>
        </Card>
      )}

      {parsedData && (
        <Card>
          <CardHeader>
            <CardTitle>Parse Results</CardTitle>
            <CardDescription>
              Extracted screenplay elements and statistics
              {parsedData.savedImportId && (
                <span className="ml-2 inline-flex items-center px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded-full">
                  ✓ Saved to Database (ID: {parsedData.savedImportId.slice(-8)})
                </span>
              )}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {/* Statistics */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="text-center p-3 bg-blue-50 rounded-lg">
                <div className="text-2xl font-bold text-blue-600">{parsedData.stats.totalScenes}</div>
                <div className="text-sm text-blue-600">Scenes</div>
              </div>
              <div className="text-center p-3 bg-green-50 rounded-lg">
                <div className="text-2xl font-bold text-green-600">{parsedData.stats.totalCharacters}</div>
                <div className="text-sm text-green-600">Characters</div>
              </div>
              <div className="text-center p-3 bg-purple-50 rounded-lg">
                <div className="text-2xl font-bold text-purple-600">{parsedData.stats.totalLocations}</div>
                <div className="text-sm text-purple-600">Locations</div>
              </div>
              <div className="text-center p-3 bg-orange-50 rounded-lg">
                <div className="text-2xl font-bold text-orange-600">{parsedData.metadata.estimatedPages}</div>
                <div className="text-sm text-orange-600">Est. Pages</div>
              </div>
            </div>

            {/* Additional Metadata */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="text-center p-3 bg-gray-50 rounded-lg">
                <div className="text-lg font-bold text-gray-600">{parsedData.stats.totalDialogueLines}</div>
                <div className="text-sm text-gray-600">Dialogue Lines</div>
              </div>
              <div className="text-center p-3 bg-gray-50 rounded-lg">
                <div className="text-lg font-bold text-gray-600">{parsedData.stats.totalActionLines}</div>
                <div className="text-sm text-gray-600">Action Lines</div>
              </div>
              <div className="text-center p-3 bg-gray-50 rounded-lg">
                <div className="text-lg font-bold text-gray-600">{parsedData.metadata.wordCount.toLocaleString()}</div>
                <div className="text-sm text-gray-600">Words</div>
              </div>
              <div className="text-center p-3 bg-gray-50 rounded-lg">
                <div className="text-lg font-bold text-gray-600 capitalize">
                  {parsedData.metadata.parseMethod
                    .replace('fdx-parser', 'FDX')
                    .replace('fountain-parser', 'Fountain')
                    .replace('text-analysis', 'Text')
                  }
                </div>
                <div className="text-sm text-gray-600">Parse Method</div>
              </div>
            </div>

            <Tabs defaultValue="items" className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="items">Items</TabsTrigger>
                <TabsTrigger value="scenes">Scenes</TabsTrigger>
                <TabsTrigger value="characters">Characters</TabsTrigger>
                <TabsTrigger value="locations">Locations</TabsTrigger>
              </TabsList>

              <TabsContent value="items" className="space-y-2">
                <div className="max-h-96 overflow-y-auto space-y-2">
                  {parsedData.items.map((item, index) => (
                    <div key={index} className="flex items-start gap-3 p-3 border rounded-lg">
                      <Badge className={getItemTypeColor(item.type)}>
                        {item.type.replace('_', ' ')}
                      </Badge>
                      <div className="flex-1">
                        <div className="text-sm text-gray-500 mb-1">Line {item.lineNumber}</div>
                        <div className="font-mono text-sm">{item.text}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="scenes" className="space-y-2">
                <div className="max-h-96 overflow-y-auto space-y-4">
                  {parsedData.scenes.map((scene) => (
                    <div key={scene.number} className="border rounded-lg p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge variant="outline">Scene {scene.number}</Badge>
                        <Badge className={getLocationTypeColor(scene.location.includes('INT') ? 'INT' : scene.location.includes('EXT') ? 'EXT' : 'UNKNOWN')}>
                          {scene.location}
                        </Badge>
                        {scene.timeOfDay && (
                          <Badge variant="secondary">{scene.timeOfDay}</Badge>
                        )}
                      </div>
                      <div className="font-mono text-sm mb-2">{scene.heading}</div>
                      <div className="text-sm text-gray-600 mb-2">
                        Characters: {scene.characters.join(', ') || 'None'}
                      </div>
                      <div className="text-sm text-gray-500">
                        {scene.items.length} items
                      </div>
                    </div>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="characters" className="space-y-2">
                <div className="max-h-96 overflow-y-auto space-y-2">
                  {parsedData.characters
                    .sort((a, b) => b.lineCount - a.lineCount)
                    .map((character, index) => (
                    <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <div className="font-medium">{character.name}</div>
                        <div className="text-sm text-gray-500">
                          Appears in scenes: {character.scenes.join(', ')}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-medium">{character.lineCount}</div>
                        <div className="text-sm text-gray-500">lines</div>
                      </div>
                    </div>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="locations" className="space-y-2">
                <div className="max-h-96 overflow-y-auto space-y-2">
                  {parsedData.locations
                    .sort((a, b) => b.sceneCount - a.sceneCount)
                    .map((location, index) => (
                    <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{location.name}</span>
                          <Badge className={getLocationTypeColor(location.type)}>
                            {location.type}
                          </Badge>
                        </div>
                        <div className="text-sm text-gray-500">
                          Scenes: {location.scenes.join(', ')}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-medium">{location.sceneCount}</div>
                        <div className="text-sm text-gray-500">scenes</div>
                      </div>
                    </div>
                  ))}
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
