'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Skeleton } from './ui/skeleton';
import { Button } from './ui/button';
import { Progress } from './ui/progress';

interface Location {
  id: string;
  name: string;
  type: 'INT' | 'EXT' | 'UNKNOWN';
  sceneCount: number;
  scenes: number[];
  totalDuration: string | null;
  importance: string | null;
}

interface Scene {
  id: string;
  number: number;
  heading: string;
  location: string;
  timeOfDay: string | null;
  characters: string[];
}

interface ScreenplayData {
  id: string;
  title: string | null;
  fileName: string;
  locations: Location[];
  scenes: Scene[];
  totalScenes: number;
}

interface LocationsViewProps {
  screenplayId: string;
}

export default function LocationsView({ screenplayId }: LocationsViewProps) {
  const [data, setData] = useState<ScreenplayData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(null);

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

  const getLocationTypeColor = (type: string) => {
    switch (type) {
      case 'INT': return 'bg-blue-100 text-blue-800';
      case 'EXT': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getImportanceColor = (importance: string | null) => {
    switch (importance) {
      case 'Primary': return 'bg-red-100 text-red-800';
      case 'Secondary': return 'bg-yellow-100 text-yellow-800';
      case 'Minor': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const calculateUsagePercentage = (location: Location) => {
    if (!data) return 0;
    return (location.sceneCount / data.totalScenes) * 100;
  };

  const getLocationImportance = (location: Location): string => {
    const usage = calculateUsagePercentage(location);
    if (usage >= 20) return 'Primary';
    if (usage >= 10) return 'Secondary';
    return 'Minor';
  };

  const getScenesForLocation = (location: Location) => {
    if (!data) return [];
    return data.scenes.filter(scene => location.scenes.includes(scene.number));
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

  const sortedLocations = [...data.locations].sort((a, b) => b.sceneCount - a.sceneCount);

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle>{data.title || data.fileName}</CardTitle>
          <CardDescription>
            {data.locations.length} unique locations across {data.totalScenes} scenes
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {data.locations.filter(l => l.type === 'INT').length}
              </div>
              <div className="text-sm text-blue-600">Interior Locations</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {data.locations.filter(l => l.type === 'EXT').length}
              </div>
              <div className="text-sm text-green-600">Exterior Locations</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">
                {sortedLocations.filter(l => calculateUsagePercentage(l) >= 10).length}
              </div>
              <div className="text-sm text-purple-600">Major Locations</div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Locations List */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Location Breakdown</h2>
          {sortedLocations.map((location) => {
            const importance = getLocationImportance(location);
            const usagePercentage = calculateUsagePercentage(location);
            
            return (
              <Card 
                key={location.id} 
                className={`cursor-pointer transition-all ${
                  selectedLocation?.id === location.id ? 'ring-2 ring-blue-500' : ''
                }`}
                onClick={() => setSelectedLocation(location)}
              >
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Badge className={getLocationTypeColor(location.type)} variant="secondary">
                          {location.type}
                        </Badge>
                        {location.name}
                        <Badge className={getImportanceColor(importance)} variant="outline">
                          {importance}
                        </Badge>
                      </CardTitle>
                      <CardDescription className="mt-2 space-y-1">
                        <div>
                          Used in <strong>{location.sceneCount}</strong> scenes 
                          ({usagePercentage.toFixed(1)}% of screenplay)
                        </div>
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Usage Frequency</span>
                      <span>{usagePercentage.toFixed(1)}%</span>
                    </div>
                    <Progress value={usagePercentage} className="h-2" />
                    
                    <div className="flex flex-wrap gap-1 mt-3">
                      <span className="text-sm text-gray-600">Scenes:</span>
                      {location.scenes.slice(0, 8).map((sceneNum) => (
                        <Badge key={sceneNum} variant="outline" className="text-xs">
                          {sceneNum}
                        </Badge>
                      ))}
                      {location.scenes.length > 8 && (
                        <Badge variant="outline" className="text-xs">
                          +{location.scenes.length - 8} more
                        </Badge>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Location Details */}
        <div>
          <h2 className="text-xl font-semibold mb-4">Location Scenes</h2>
          {selectedLocation ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Badge className={getLocationTypeColor(selectedLocation.type)} variant="secondary">
                    {selectedLocation.type}
                  </Badge>
                  {selectedLocation.name}
                </CardTitle>
                <CardDescription>
                  {selectedLocation.sceneCount} scenes at this location
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="max-h-96 overflow-y-auto space-y-3">
                  {getScenesForLocation(selectedLocation).map((scene) => (
                    <div key={scene.id} className="p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-start justify-between mb-2">
                        <div className="font-medium">
                          Scene {scene.number}
                          {scene.timeOfDay && (
                            <Badge variant="outline" className="ml-2 text-xs">
                              {scene.timeOfDay}
                            </Badge>
                          )}
                        </div>
                      </div>
                      <div className="text-sm text-gray-700 mb-2">
                        {scene.heading}
                      </div>
                      {scene.characters.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          <span className="text-xs text-gray-600">Characters:</span>
                          {scene.characters.map((character, idx) => (
                            <Badge key={idx} variant="outline" className="text-xs">
                              {character}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                  {getScenesForLocation(selectedLocation).length === 0 && (
                    <div className="text-center text-gray-500">
                      No scenes found for this location
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="p-6">
                <div className="text-center text-gray-500">
                  Select a location to view its scenes
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
