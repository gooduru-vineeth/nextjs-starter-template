'use client';

import { useState, useEffect } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { IngestTextForm } from './IngestTextForm';
import { IngestUrlForm } from './IngestUrlForm';
import { IngestFileUpload } from './IngestFileUpload';

interface Project {
  id: string;
  name: string;
}

export function NewConversationView() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [isLoadingProjects, setIsLoadingProjects] = useState(true);

  useEffect(() => {
    async function loadProjects() {
      try {
        const response = await fetch('/api/projects');
        if (response.ok) {
          const data = await response.json();
          setProjects(data);
          if (data.length > 0) {
            setSelectedProjectId(data[0].id);
          }
        }
      } finally {
        setIsLoadingProjects(false);
      }
    }
    loadProjects();
  }, []);

  if (isLoadingProjects) {
    return (
      <div className='flex items-center justify-center p-8'>
        <p className='text-muted-foreground'>Loading projects...</p>
      </div>
    );
  }

  if (projects.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>No Projects Yet</CardTitle>
          <CardDescription>
            Create a project first to organize your conversations.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className='space-y-6'>
      <div className='space-y-2'>
        <Label>Project</Label>
        <Select value={selectedProjectId} onValueChange={setSelectedProjectId}>
          <SelectTrigger className='w-[280px]'>
            <SelectValue placeholder='Select a project' />
          </SelectTrigger>
          <SelectContent>
            {projects.map((project) => (
              <SelectItem key={project.id} value={project.id}>
                {project.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Tabs defaultValue='paste'>
        <TabsList>
          <TabsTrigger value='paste'>Paste Text</TabsTrigger>
          <TabsTrigger value='url'>Import URL</TabsTrigger>
          <TabsTrigger value='upload'>Upload File</TabsTrigger>
        </TabsList>

        <TabsContent value='paste' className='mt-4'>
          <Card>
            <CardHeader>
              <CardTitle>Paste Text</CardTitle>
              <CardDescription>
                Copy and paste any text content to start listening.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <IngestTextForm projectId={selectedProjectId} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value='url' className='mt-4'>
          <Card>
            <CardHeader>
              <CardTitle>Import from URL</CardTitle>
              <CardDescription>
                Paste a link to any article, blog post, or documentation page.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <IngestUrlForm projectId={selectedProjectId} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value='upload' className='mt-4'>
          <Card>
            <CardHeader>
              <CardTitle>Upload Document</CardTitle>
              <CardDescription>
                Upload a PDF, text file, Markdown, or Word document.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <IngestFileUpload projectId={selectedProjectId} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
