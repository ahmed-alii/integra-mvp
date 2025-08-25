'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Skeleton } from './ui/skeleton';
import { Button } from './ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Input } from './ui/input';

interface ProductionElement {
  id: string;
  type: string;
  item: string;
  description: string;
  sceneNumbers: number[];
  importance: 'essential' | 'important' | 'background';
  category: string | null;
}

interface ScreenplayData {
  id: string;
  title: string | null;
  fileName: string;
  productionElements: ProductionElement[];
}

interface ProductionViewProps {
  screenplayId: string;
}

export default function ProductionView({ screenplayId }: ProductionViewProps) {
  const [data, setData] = useState<ScreenplayData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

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

  const getImportanceColor = (importance: string) => {
    switch (importance) {
      case 'essential': return 'bg-red-100 text-red-800';
      case 'important': return 'bg-yellow-100 text-yellow-800';
      case 'background': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'prop': return 'bg-blue-100 text-blue-800';
      case 'costume': return 'bg-purple-100 text-purple-800';
      case 'makeup': return 'bg-pink-100 text-pink-800';
      case 'vehicle': return 'bg-green-100 text-green-800';
      case 'special_effect': return 'bg-orange-100 text-orange-800';
      case 'weapon': return 'bg-red-100 text-red-800';
      case 'technology': return 'bg-indigo-100 text-indigo-800';
      case 'animal': return 'bg-amber-100 text-amber-800';
      case 'weather': return 'bg-sky-100 text-sky-800';
      case 'sound_effect': return 'bg-emerald-100 text-emerald-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const groupElementsByType = (elements: ProductionElement[]) => {
    return elements.reduce((groups: { [key: string]: ProductionElement[] }, element) => {
      if (!groups[element.type]) {
        groups[element.type] = [];
      }
      groups[element.type].push(element);
      return groups;
    }, {});
  };

  const filterElements = (elements: ProductionElement[]) => {
    if (!searchTerm) return elements;
    return elements.filter(element =>
      element.item.toLowerCase().includes(searchTerm.toLowerCase()) ||
      element.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      element.category?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  };

  const getElementsByImportance = (elements: ProductionElement[], importance: string) => {
    return elements.filter(element => element.importance === importance);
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
            <div className="text-red-600 mb-2">Error loading production data</div>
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

  const filteredElements = filterElements(data.productionElements || []);
  const groupedElements = groupElementsByType(filteredElements);
  const elementsByImportance = {
    essential: getElementsByImportance(filteredElements, 'essential'),
    important: getElementsByImportance(filteredElements, 'important'),
    background: getElementsByImportance(filteredElements, 'background')
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle>{data.title || data.fileName}</CardTitle>
          <CardDescription>
            {filteredElements.length} production elements identified
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Search */}
      <Card>
        <CardContent className="p-4">
          <Input
            placeholder="Search production elements..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="max-w-md"
          />
        </CardContent>
      </Card>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">
                {elementsByImportance.essential.length}
              </div>
              <div className="text-sm text-red-600">Essential</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-600">
                {elementsByImportance.important.length}
              </div>
              <div className="text-sm text-yellow-600">Important</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-600">
                {elementsByImportance.background.length}
              </div>
              <div className="text-sm text-gray-600">Background</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {Object.keys(groupedElements).length}
              </div>
              <div className="text-sm text-blue-600">Categories</div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Production Elements */}
      <Tabs defaultValue="by-type" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="by-type">By Type</TabsTrigger>
          <TabsTrigger value="by-importance">By Importance</TabsTrigger>
        </TabsList>

        <TabsContent value="by-type" className="space-y-4">
          {Object.entries(groupedElements).map(([type, elements]) => (
            <Card key={type}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Badge className={getTypeColor(type)} variant="secondary">
                    {type.replace('_', ' ').toUpperCase()}
                  </Badge>
                  <span className="text-lg">{elements.length} items</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {elements.map((element) => (
                    <div key={element.id} className="p-3 border rounded-lg bg-gray-50">
                      <div className="flex items-start justify-between mb-2">
                        <div className="font-medium">{element.item}</div>
                        <Badge className={getImportanceColor(element.importance)} variant="outline">
                          {element.importance}
                        </Badge>
                      </div>
                      {element.category && (
                        <div className="text-sm text-gray-600 mb-2">
                          {element.category}
                        </div>
                      )}
                      <div className="text-sm text-gray-700 mb-2">
                        {element.description.length > 100 
                          ? element.description.substring(0, 100) + '...'
                          : element.description}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        <span className="text-xs text-gray-600">Scenes:</span>
                        {element.sceneNumbers.slice(0, 5).map((sceneNum) => (
                          <Badge key={sceneNum} variant="outline" className="text-xs">
                            {sceneNum}
                          </Badge>
                        ))}
                        {element.sceneNumbers.length > 5 && (
                          <Badge variant="outline" className="text-xs">
                            +{element.sceneNumbers.length - 5} more
                          </Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="by-importance" className="space-y-4">
          {Object.entries(elementsByImportance).map(([importance, elements]) => (
            <Card key={importance}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Badge className={getImportanceColor(importance)} variant="secondary">
                    {importance.toUpperCase()}
                  </Badge>
                  <span className="text-lg">{elements.length} items</span>
                </CardTitle>
                <CardDescription>
                  {importance === 'essential' && 'Critical items that must be acquired for filming'}
                  {importance === 'important' && 'Items that enhance the production but may have alternatives'}
                  {importance === 'background' && 'Set decoration and atmosphere items'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {elements.map((element) => (
                    <div key={element.id} className="p-3 border rounded-lg bg-gray-50">
                      <div className="flex items-start justify-between mb-2">
                        <div className="font-medium">{element.item}</div>
                        <Badge className={getTypeColor(element.type)} variant="outline">
                          {element.type.replace('_', ' ')}
                        </Badge>
                      </div>
                      {element.category && (
                        <div className="text-sm text-gray-600 mb-2">
                          {element.category}
                        </div>
                      )}
                      <div className="text-sm text-gray-700 mb-2">
                        {element.description.length > 100 
                          ? element.description.substring(0, 100) + '...'
                          : element.description}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        <span className="text-xs text-gray-600">Scenes:</span>
                        {element.sceneNumbers.slice(0, 5).map((sceneNum) => (
                          <Badge key={sceneNum} variant="outline" className="text-xs">
                            {sceneNum}
                          </Badge>
                        ))}
                        {element.sceneNumbers.length > 5 && (
                          <Badge variant="outline" className="text-xs">
                            +{element.sceneNumbers.length - 5} more
                          </Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>
      </Tabs>
    </div>
  );
}
