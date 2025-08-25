'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Skeleton } from './ui/skeleton';

interface ScreenplayImport {
  id: string;
  createdAt: string;
  fileName: string;
  fileSize: number;
  parseMethod: string;
  title: string | null;
  wordCount: number;
  estimatedPages: number;
  totalLines: number;
  totalScenes: number;
  totalCharacters: number;
  totalLocations: number;
  totalDialogueLines: number;
  totalActionLines: number;
  _count: {
    scenes: number;
    characters: number;
    locations: number;
    items: number;
  };
}

export default function ScreenplayList() {
  const [screenplays, setScreenplays] = useState<ScreenplayImport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchScreenplays();
  }, []);

  const fetchScreenplays = async () => {
    try {
      const response = await fetch('/api/screenplay-imports');
      if (!response.ok) {
        throw new Error('Failed to fetch screenplays');
      }
      const data = await response.json();
      setScreenplays(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const getParseMethodColor = (method: string) => {
    switch (method) {
      case 'fdx-parser': return 'bg-blue-100 text-blue-800';
      case 'fountain-parser': return 'bg-green-100 text-green-800';
      case 'text-analysis': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getParseMethodLabel = (method: string) => {
    switch (method) {
      case 'fdx-parser': return 'FDX';
      case 'fountain-parser': return 'Fountain';
      case 'text-analysis': return 'Text';
      default: return method;
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
          <Card key={i}>
            <CardHeader>
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-64" />
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[...Array(4)].map((_, j) => (
                  <Skeleton key={j} className="h-16" />
                ))}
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
            <div className="text-red-600 mb-2">Error loading screenplays</div>
            <div className="text-sm text-gray-600 mb-4">{error}</div>
            {error.includes('Database connection') && (
              <div className="text-xs text-gray-500 mb-4">
                <p>To fix this issue:</p>
                <ul className="list-disc list-inside text-left mt-2">
                  <li>Install and start MongoDB locally, or</li>
                  <li>Set up MongoDB Atlas (cloud) in your .env file</li>
                  <li>Upload a screenplay first to create database entries</li>
                </ul>
              </div>
            )}
            <div className="flex gap-2 justify-center">
              <Button onClick={fetchScreenplays} variant="outline">
                Try Again
              </Button>
              <Link href="/">
                <Button>Upload Screenplay</Button>
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (screenplays.length === 0) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center">
            <div className="text-gray-600 mb-2">No screenplays found</div>
            <div className="text-sm text-gray-500 mb-4">
              Import your first screenplay to get started
            </div>
            <Link href="/">
              <Button>Import Screenplay</Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {screenplays.map((screenplay) => (
        <Card key={screenplay.id}>
          <CardHeader>
            <div className="flex items-start justify-between">
              <div>
                <CardTitle className="text-xl">
                  {screenplay.title || screenplay.fileName}
                </CardTitle>
                <CardDescription className="flex items-center gap-2 mt-1">
                  <span>{screenplay.fileName}</span>
                  <Badge className={getParseMethodColor(screenplay.parseMethod)}>
                    {getParseMethodLabel(screenplay.parseMethod)}
                  </Badge>
                  <span className="text-xs">
                    {formatFileSize(screenplay.fileSize)} • {formatDate(screenplay.createdAt)}
                  </span>
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {/* Statistics Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="text-center p-3 bg-blue-50 rounded-lg">
                <div className="text-2xl font-bold text-blue-600">{screenplay.totalScenes}</div>
                <div className="text-sm text-blue-600">Scenes</div>
              </div>
              <div className="text-center p-3 bg-green-50 rounded-lg">
                <div className="text-2xl font-bold text-green-600">{screenplay.totalCharacters}</div>
                <div className="text-sm text-green-600">Characters</div>
              </div>
              <div className="text-center p-3 bg-purple-50 rounded-lg">
                <div className="text-2xl font-bold text-purple-600">{screenplay.totalLocations}</div>
                <div className="text-sm text-purple-600">Locations</div>
              </div>
              <div className="text-center p-3 bg-orange-50 rounded-lg">
                <div className="text-2xl font-bold text-orange-600">{screenplay.estimatedPages}</div>
                <div className="text-sm text-orange-600">Est. Pages</div>
              </div>
            </div>

            {/* Additional Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="text-center p-3 bg-gray-50 rounded-lg">
                <div className="text-lg font-bold text-gray-600">{screenplay.totalDialogueLines}</div>
                <div className="text-sm text-gray-600">Dialogue Lines</div>
              </div>
              <div className="text-center p-3 bg-gray-50 rounded-lg">
                <div className="text-lg font-bold text-gray-600">{screenplay.totalActionLines}</div>
                <div className="text-sm text-gray-600">Action Lines</div>
              </div>
              <div className="text-center p-3 bg-gray-50 rounded-lg">
                <div className="text-lg font-bold text-gray-600">{screenplay.wordCount.toLocaleString()}</div>
                <div className="text-sm text-gray-600">Words</div>
              </div>
              <div className="text-center p-3 bg-gray-50 rounded-lg">
                <div className="text-lg font-bold text-gray-600">{screenplay.totalLines}</div>
                <div className="text-sm text-gray-600">Total Lines</div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-2">
              <Link href={`/my-screenplays/${screenplay.id}/scenes`}>
                <Button variant="outline" size="sm">
                  📋 Scenes ({screenplay._count.scenes})
                </Button>
              </Link>
              <Link href={`/my-screenplays/${screenplay.id}/characters`}>
                <Button variant="outline" size="sm">
                  👥 Characters ({screenplay._count.characters})
                </Button>
              </Link>
              <Link href={`/my-screenplays/${screenplay.id}/locations`}>
                <Button variant="outline" size="sm">
                  📍 Locations ({screenplay._count.locations})
                </Button>
              </Link>
              <Link href={`/my-screenplays/${screenplay.id}/production`}>
                <Button variant="outline" size="sm">
                  🎬 Production Breakdown
                </Button>
              </Link>
              <Link href={`/my-screenplays/${screenplay.id}/items`}>
                <Button variant="outline" size="sm">
                  📝 All Items ({screenplay._count.items})
                </Button>
              </Link>
              <Link href={`/my-screenplays/${screenplay.id}/analytics`}>
                <Button variant="outline" size="sm">
                  📊 Analytics
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
