'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Skeleton } from './ui/skeleton';
import { Button } from './ui/button';
import { Progress } from './ui/progress';

interface Character {
  id: string;
  name: string;
  lineCount: number;
  scenes: number[];
  firstAppearance: number | null;
  lastAppearance: number | null;
  totalWords: number | null;
  dialogueItems: Array<{
    id: string;
    text: string;
    lineNumber: number;
  }>;
}

interface ScreenplayData {
  id: string;
  title: string | null;
  fileName: string;
  characters: Character[];
  totalScenes: number;
}

interface CharactersViewProps {
  screenplayId: string;
}

export default function CharactersView({ screenplayId }: CharactersViewProps) {
  const [data, setData] = useState<ScreenplayData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCharacter, setSelectedCharacter] = useState<Character | null>(null);

  useEffect(() => {
    fetchScreenplayData();
  }, [screenplayId]);

  const fetchScreenplayData = async () => {
    try {
      const response = await fetch(`/api/screenplay-imports?id=${screenplayId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch screenplay data');
      }
      const data = await response.json();
      setData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const getCharacterColor = (index: number) => {
    const colors = [
      'bg-blue-100 text-blue-800',
      'bg-green-100 text-green-800',
      'bg-purple-100 text-purple-800',
      'bg-orange-100 text-orange-800',
      'bg-pink-100 text-pink-800',
      'bg-indigo-100 text-indigo-800',
      'bg-yellow-100 text-yellow-800',
      'bg-red-100 text-red-800',
    ];
    return colors[index % colors.length];
  };

  const calculateScreenTime = (character: Character) => {
    if (!data) return 0;
    return (character.scenes.length / data.totalScenes) * 100;
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[...Array(5)].map((_, i) => (
          <Card key={i}>
            <CardHeader>
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-64" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-20" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center">
            <div className="text-red-600 mb-2">Error loading screenplay</div>
            <div className="text-sm text-gray-600 mb-4">{error}</div>
            <Button onClick={fetchScreenplayData} variant="outline">
              Try Again
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!data) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center">
            <div className="text-gray-600">Screenplay not found</div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const sortedCharacters = [...data.characters].sort((a, b) => b.lineCount - a.lineCount);

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle>{data.title || data.fileName}</CardTitle>
          <CardDescription>
            {data.characters.length} characters with dialogue
          </CardDescription>
        </CardHeader>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Characters List */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Character Analysis</h2>
          {sortedCharacters.map((character, index) => (
            <Card 
              key={character.id} 
              className={`cursor-pointer transition-all ${
                selectedCharacter?.id === character.id ? 'ring-2 ring-blue-500' : ''
              }`}
              onClick={() => setSelectedCharacter(character)}
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Badge className={getCharacterColor(index)} variant="secondary">
                        {character.name}
                      </Badge>
                      {index === 0 && (
                        <Badge variant="outline" className="text-xs">
                          👑 Protagonist
                        </Badge>
                      )}
                    </CardTitle>
                    <CardDescription className="mt-2 space-y-1">
                      <div>
                        <strong>{character.lineCount}</strong> dialogue lines • 
                        <strong> {character.totalWords || 0}</strong> words spoken
                      </div>
                      <div>
                        Appears in <strong>{character.scenes.length}</strong> scenes 
                        ({calculateScreenTime(character).toFixed(1)}% screen time)
                      </div>
                      {character.firstAppearance && character.lastAppearance && (
                        <div className="text-sm">
                          Scene {character.firstAppearance} → {character.lastAppearance}
                        </div>
                      )}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Screen Time</span>
                    <span>{calculateScreenTime(character).toFixed(1)}%</span>
                  </div>
                  <Progress value={calculateScreenTime(character)} className="h-2" />
                  
                  <div className="flex flex-wrap gap-1 mt-3">
                    <span className="text-sm text-gray-600">Scenes:</span>
                    {character.scenes.slice(0, 10).map((sceneNum) => (
                      <Badge key={sceneNum} variant="outline" className="text-xs">
                        {sceneNum}
                      </Badge>
                    ))}
                    {character.scenes.length > 10 && (
                      <Badge variant="outline" className="text-xs">
                        +{character.scenes.length - 10} more
                      </Badge>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Character Details */}
        <div>
          <h2 className="text-xl font-semibold mb-4">Character Dialogue</h2>
          {selectedCharacter ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Badge className={getCharacterColor(sortedCharacters.findIndex(c => c.id === selectedCharacter.id))} variant="secondary">
                    {selectedCharacter.name}
                  </Badge>
                  Dialogue Lines
                </CardTitle>
                <CardDescription>
                  {selectedCharacter.dialogueItems.length} dialogue entries
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="max-h-96 overflow-y-auto space-y-3">
                  {selectedCharacter.dialogueItems.map((dialogue) => (
                    <div key={dialogue.id} className="p-3 bg-gray-50 rounded-lg">
                      <div className="text-xs text-gray-500 mb-1">
                        Line {dialogue.lineNumber}
                      </div>
                      <div className="font-mono text-sm">
                        "{dialogue.text}"
                      </div>
                    </div>
                  ))}
                  {selectedCharacter.dialogueItems.length === 0 && (
                    <div className="text-center text-gray-500">
                      No dialogue items found for this character
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="p-6">
                <div className="text-center text-gray-500">
                  Select a character to view their dialogue
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
