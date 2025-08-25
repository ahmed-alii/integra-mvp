'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Skeleton } from './ui/skeleton';
import { Button } from './ui/button';

interface Scene {
  id: string;
  number: number;
  heading: string;
  location: string;
  timeOfDay: string | null;
  characters: string[];
  items: Array<{
    id: string;
    type: string;
    text: string;
    lineNumber: number;
  }>;
}

interface ScreenplayData {
  id: string;
  title: string | null;
  fileName: string;
  scenes: Scene[];
}

interface ScenesViewProps {
  screenplayId: string;
}

export default function ScenesView({ screenplayId }: ScenesViewProps) {
  const [data, setData] = useState<ScreenplayData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedScenes, setExpandedScenes] = useState<Set<string>>(new Set());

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
      console.log('Fetched screenplay data:', data);
      setData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const toggleSceneExpansion = (sceneId: string) => {
    const newExpanded = new Set(expandedScenes);
    if (newExpanded.has(sceneId)) {
      newExpanded.delete(sceneId);
    } else {
      newExpanded.add(sceneId);
    }
    setExpandedScenes(newExpanded);
  };

  const getItemTypeColor = (type: string) => {
    switch (type) {
      case 'scene_heading': return 'bg-blue-100 text-blue-800';
      case 'character': return 'bg-green-100 text-green-800';
      case 'dialogue': return 'bg-yellow-100 text-yellow-800';
      case 'action': return 'bg-gray-100 text-gray-800';
      case 'parenthetical': return 'bg-purple-100 text-purple-800';
      case 'transition': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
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
            {error.includes('Database connection') && (
              <div className="text-xs text-gray-500 mb-4">
                Please ensure MongoDB is running and try uploading a screenplay first.
              </div>
            )}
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle>{data.title || data.fileName}</CardTitle>
          <CardDescription>
            {data.scenes?.length || 0} scenes total
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Scenes List */}
      <div className="space-y-4">
        {data.scenes && data.scenes.length > 0 ? (
          data.scenes.map((scene) => {
          const isExpanded = expandedScenes.has(scene.id);
          
          return (
            <Card key={scene.id}>
              <CardHeader className="cursor-pointer" onClick={() => toggleSceneExpansion(scene.id)}>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-lg flex items-center gap-2">
                      Scene {scene.number}: {scene.location}
                      {scene.timeOfDay && (
                        <Badge variant="secondary">{scene.timeOfDay}</Badge>
                      )}
                    </CardTitle>
                    <CardDescription className="mt-1">
                      {scene.heading}
                    </CardDescription>
                    {scene.characters.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        <span className="text-sm text-gray-600">Characters:</span>
                        {scene.characters.map((character, idx) => (
                          <Badge key={idx} variant="outline" className="text-xs">
                            {character}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{scene.items?.length || 0} items</Badge>
                    <Button variant="ghost" size="sm">
                      {isExpanded ? '▼' : '▶'}
                    </Button>
                  </div>
                </div>
              </CardHeader>
              
              {isExpanded && (
                <CardContent>
                  <div className="space-y-3">
                    {scene.items && scene.items.length > 0 ? (
                      scene.items.map((item) => (
                      <div key={item.id} className="flex items-start gap-3 p-3 border rounded-lg bg-gray-50">
                        <Badge className={getItemTypeColor(item.type)} variant="secondary">
                          {item.type.replace('_', ' ')}
                        </Badge>
                        <div className="flex-1">
                          <div className="text-sm text-gray-500 mb-1">
                            Line {item.lineNumber}
                          </div>
                          <div className="font-mono text-sm whitespace-pre-wrap">
                            {item.text}
                          </div>
                        </div>
                      </div>
                      ))
                    ) : (
                      <div className="text-center text-gray-500 py-4">
                        No items found for this scene
                      </div>
                    )}
                  </div>
                </CardContent>
              )}
            </Card>
          );
        })
        ) : (
          <Card>
            <CardContent className="p-6">
              <div className="text-center text-gray-500">
                No scenes found for this screenplay
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
