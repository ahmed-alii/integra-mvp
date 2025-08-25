'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Skeleton } from './ui/skeleton';
import { Button } from './ui/button';
import { Progress } from './ui/progress';

interface AnalyticsData {
  id: string;
  averageSceneLength: number | null;
  dialogueToActionRatio: number | null;
  characterDistribution: Record<string, number> | null;
  protagonistName: string | null;
  readingTime: number | null;
  estimatedRuntime: number | null;
  complexityScore: number | null;
  actBreaks: number[];
}

interface ScreenplayData {
  id: string;
  title: string | null;
  fileName: string;
  totalScenes: number;
  totalCharacters: number;
  totalLocations: number;
  wordCount: number;
  estimatedPages: number;
  characters: Array<{
    name: string;
    lineCount: number;
    totalWords: number | null;
  }>;
  scenes: Array<{
    number: number;
    heading: string;
    location: string;
    characters: string[];
  }>;
}

interface AnalyticsViewProps {
  screenplayId: string;
}

export default function AnalyticsView({ screenplayId }: AnalyticsViewProps) {
  const [screenplayData, setScreenplayData] = useState<ScreenplayData | null>(null);
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, [screenplayId]);

  const fetchData = async () => {
    try {
      // Fetch screenplay data
      const screenplayResponse = await fetch(`/api/screenplay-imports?id=${screenplayId}`);
      if (!screenplayResponse.ok) {
        throw new Error('Failed to fetch screenplay data');
      }
      const screenplay = await screenplayResponse.json();
      setScreenplayData(screenplay);

      // Fetch analytics data
      try {
        const analyticsResponse = await fetch(`/api/screenplay-analytics?id=${screenplayId}`);
        if (analyticsResponse.ok) {
          const analytics = await analyticsResponse.json();
          setAnalyticsData(analytics);
        }
      } catch (analyticsError) {
        console.log('Analytics data not available yet');
        // Analytics might not be available yet, that's okay
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const calculatePacingScore = () => {
    if (!screenplayData) return 0;
    
    // Simple pacing calculation based on various factors
    let score = 50; // Base score
    
    // Adjust based on page count (100-120 pages is ideal)
    const pages = screenplayData.estimatedPages;
    if (pages >= 100 && pages <= 120) score += 20;
    else if (pages >= 90 && pages <= 130) score += 10;
    else score -= 10;
    
    // Adjust based on scene count (aim for 40-60 scenes)
    const scenes = screenplayData.totalScenes;
    if (scenes >= 40 && scenes <= 60) score += 15;
    else if (scenes >= 30 && scenes <= 70) score += 5;
    else score -= 10;
    
    // Adjust based on character count (5-15 speaking characters is good)
    const characters = screenplayData.totalCharacters;
    if (characters >= 5 && characters <= 15) score += 15;
    else if (characters >= 3 && characters <= 20) score += 5;
    else score -= 5;
    
    return Math.max(0, Math.min(100, score));
  };

  const getGenrePrediction = () => {
    if (!screenplayData) return 'Unknown';
    
    // Simple genre prediction based on characteristics
    const ratio = analyticsData?.dialogueToActionRatio || 0;
    const locations = screenplayData.totalLocations;
    const characters = screenplayData.totalCharacters;
    
    if (ratio > 2.0 && characters <= 8) return 'Drama/Character Study';
    if (ratio < 0.8 && locations > 15) return 'Action/Adventure';
    if (characters >= 10 && ratio > 1.5) return 'Ensemble/Comedy';
    if (locations <= 5 && characters <= 6) return 'Thriller/Horror';
    
    return 'Drama';
  };

  const getCharacterArcs = () => {
    if (!screenplayData) return [];
    
    return screenplayData.characters
      .filter(char => char.lineCount >= 5)
      .map(char => {
        const appearances = screenplayData.scenes.filter(scene => 
          scene.characters.includes(char.name)
        ).length;
        
        const screenTime = (appearances / screenplayData.totalScenes) * 100;
        
        let arcType = 'Supporting';
        if (screenTime >= 50) arcType = 'Protagonist';
        else if (screenTime >= 25) arcType = 'Major Character';
        else if (screenTime >= 10) arcType = 'Secondary Character';
        
        return {
          name: char.name,
          arcType,
          screenTime: screenTime.toFixed(1),
          lineCount: char.lineCount,
          wordCount: char.totalWords || 0
        };
      })
      .sort((a, b) => parseFloat(b.screenTime) - parseFloat(a.screenTime));
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i}>
            <CardHeader>
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-64" />
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <Skeleton className="h-20" />
                <Skeleton className="h-20" />
              </div>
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
            <div className="text-red-600 mb-2">Error loading analytics</div>
            <div className="text-sm text-gray-600 mb-4">{error}</div>
            <Button onClick={fetchData} variant="outline">
              Try Again
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!screenplayData) {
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

  const pacingScore = calculatePacingScore();
  const genrePrediction = getGenrePrediction();
  const characterArcs = getCharacterArcs();

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle>{screenplayData.title || screenplayData.fileName}</CardTitle>
          <CardDescription>
            Advanced screenplay analysis and insights
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {analyticsData?.complexityScore || 'N/A'}
              </div>
              <div className="text-sm text-blue-600">Complexity Score</div>
              <div className="text-xs text-gray-500 mt-1">
                Based on characters, locations, and structure
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {pacingScore}
              </div>
              <div className="text-sm text-green-600">Pacing Score</div>
              <div className="text-xs text-gray-500 mt-1">
                Scene structure and flow analysis
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">
                {analyticsData?.readingTime || Math.ceil(screenplayData.wordCount / 200)}
              </div>
              <div className="text-sm text-purple-600">Reading Time (min)</div>
              <div className="text-xs text-gray-500 mt-1">
                Estimated reading duration
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">
                {analyticsData?.estimatedRuntime || Math.ceil(screenplayData.estimatedPages * 1.2)}
              </div>
              <div className="text-sm text-orange-600">Runtime (min)</div>
              <div className="text-xs text-gray-500 mt-1">
                Estimated screen time
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Analysis Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Story Structure */}
        <Card>
          <CardHeader>
            <CardTitle>Story Structure</CardTitle>
            <CardDescription>Structural analysis and pacing</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>Dialogue to Action Ratio</span>
                <span>{analyticsData?.dialogueToActionRatio?.toFixed(2) || 'N/A'}</span>
              </div>
              {analyticsData?.dialogueToActionRatio && (
                <Progress 
                  value={Math.min((analyticsData.dialogueToActionRatio / 3) * 100, 100)} 
                  className="h-2" 
                />
              )}
              <div className="text-xs text-gray-500 mt-1">
                Ideal range: 1.0 - 2.0 (balanced dialogue and action)
              </div>
            </div>
            
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>Average Scene Length</span>
                <span>{analyticsData?.averageSceneLength?.toFixed(1) || 'N/A'} lines</span>
              </div>
            </div>
            
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>Predicted Genre</span>
                <Badge variant="outline">{genrePrediction}</Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Character Analysis */}
        <Card>
          <CardHeader>
            <CardTitle>Character Breakdown</CardTitle>
            <CardDescription>Character roles and screen time</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {characterArcs.slice(0, 6).map((char, index) => (
                <div key={char.name} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge 
                      variant={index === 0 ? 'default' : 'outline'}
                      className="text-xs"
                    >
                      {char.arcType}
                    </Badge>
                    <span className="font-medium">{char.name}</span>
                  </div>
                  <div className="text-sm text-gray-600">
                    {char.screenTime}% • {char.lineCount} lines
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Character Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Character Screen Time</CardTitle>
            <CardDescription>Distribution of dialogue across characters</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {analyticsData?.characterDistribution ? 
                Object.entries(analyticsData.characterDistribution)
                  .sort(([,a], [,b]) => (b as number) - (a as number))
                  .slice(0, 6)
                  .map(([name, percentage]) => (
                    <div key={name} className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span>{name}</span>
                        <span>{(percentage as number).toFixed(1)}%</span>
                      </div>
                      <Progress value={percentage as number} className="h-2" />
                    </div>
                  )) :
                characterArcs.slice(0, 6).map((char) => (
                  <div key={char.name} className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span>{char.name}</span>
                      <span>{char.screenTime}%</span>
                    </div>
                    <Progress value={parseFloat(char.screenTime)} className="h-2" />
                  </div>
                ))
              }
            </div>
          </CardContent>
        </Card>

        {/* Insights */}
        <Card>
          <CardHeader>
            <CardTitle>AI Insights</CardTitle>
            <CardDescription>Automated screenplay analysis</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 text-sm">
              <div className="p-3 bg-blue-50 rounded-lg">
                <strong>Structure:</strong> Your screenplay has {screenplayData.totalScenes} scenes 
                across {screenplayData.estimatedPages} pages, which is 
                {screenplayData.estimatedPages >= 90 && screenplayData.estimatedPages <= 130 ? ' within' : ' outside'} 
                the typical feature film range.
              </div>
              
              <div className="p-3 bg-green-50 rounded-lg">
                <strong>Characters:</strong> With {screenplayData.totalCharacters} speaking characters, 
                your story {screenplayData.totalCharacters <= 15 ? 'maintains good focus' : 'might benefit from character consolidation'}.
              </div>
              
              <div className="p-3 bg-purple-50 rounded-lg">
                <strong>Locations:</strong> {screenplayData.totalLocations} unique locations suggest 
                a {screenplayData.totalLocations <= 10 ? 'focused, contained' : 'expansive, potentially complex'} production.
              </div>
              
              {analyticsData?.protagonistName && (
                <div className="p-3 bg-orange-50 rounded-lg">
                  <strong>Protagonist:</strong> "{analyticsData.protagonistName}" appears to be the main character 
                  with the most dialogue and screen presence.
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
