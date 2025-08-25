'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Skeleton } from './ui/skeleton';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';

interface ScreenplayItem {
  id: string;
  type: string;
  text: string;
  lineNumber: number;
  wordCount: number | null;
  duration: number | null;
}

interface ScreenplayData {
  id: string;
  title: string | null;
  fileName: string;
  items: ScreenplayItem[];
}

interface ItemsViewProps {
  screenplayId: string;
}

export default function ItemsView({ screenplayId }: ItemsViewProps) {
  const [data, setData] = useState<ScreenplayData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 50;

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

  const filteredItems = data?.items.filter(item => {
    const matchesSearch = item.text.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === 'all' || item.type === filterType;
    return matchesSearch && matchesType;
  }) || [];

  const totalPages = Math.ceil(filteredItems.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentItems = filteredItems.slice(startIndex, endIndex);

  const itemTypeCounts = data?.items.reduce((counts: Record<string, number>, item) => {
    counts[item.type] = (counts[item.type] || 0) + 1;
    return counts;
  }, {}) || {};

  const formatDuration = (seconds: number | null) => {
    if (!seconds) return 'N/A';
    if (seconds < 60) return `${Math.round(seconds)}s`;
    return `${Math.round(seconds / 60)}m ${Math.round(seconds % 60)}s`;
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle>{data.title || data.fileName}</CardTitle>
          <CardDescription>
            {data.items.length} total items • {filteredItems.length} matching filters
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Item Type Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Item Types</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {Object.entries(itemTypeCounts).map(([type, count]) => (
              <Badge key={type} className={getItemTypeColor(type)} variant="secondary">
                {type.replace('_', ' ')}: {count}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <Input
                placeholder="Search items..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
              />
            </div>
            <div className="w-full sm:w-48">
              <Select 
                value={filterType} 
                onValueChange={(value) => {
                  setFilterType(value);
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Filter by type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="scene_heading">Scene Headings</SelectItem>
                  <SelectItem value="action">Action</SelectItem>
                  <SelectItem value="character">Characters</SelectItem>
                  <SelectItem value="dialogue">Dialogue</SelectItem>
                  <SelectItem value="parenthetical">Parentheticals</SelectItem>
                  <SelectItem value="transition">Transitions</SelectItem>
                  <SelectItem value="shot">Shots</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Items List */}
      <div className="space-y-2">
        {currentItems.map((item) => (
          <Card key={item.id}>
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <Badge className={getItemTypeColor(item.type)} variant="secondary">
                  {item.type.replace('_', ' ')}
                </Badge>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-sm text-gray-500">
                      Line {item.lineNumber}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      {item.wordCount && (
                        <span>{item.wordCount} words</span>
                      )}
                      {item.duration && (
                        <span>~{formatDuration(item.duration)}</span>
                      )}
                    </div>
                  </div>
                  <div className="font-mono text-sm whitespace-pre-wrap break-words">
                    {item.text}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-600">
                Showing {startIndex + 1}-{Math.min(endIndex, filteredItems.length)} of {filteredItems.length} items
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                >
                  Previous
                </Button>
                <span className="text-sm">
                  Page {currentPage} of {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                >
                  Next
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
