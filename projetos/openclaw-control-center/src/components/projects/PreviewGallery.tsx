import { Card } from '@/components/ui'
import { Badge } from '@/components/ui'
import { Button } from '@/components/ui'
import type { Project } from '@/types'
import * as Icons from 'lucide-react'
import { clsx } from 'clsx'

interface PreviewGalleryProps {
  project: Project
}

export function PreviewGallery({ project }: PreviewGalleryProps) {
  const hasPreview = project.previewImages?.desktop || project.previewImages?.mobile
  
  return (
    <Card variant="glass" padding="md">
      <h3 className="font-medium text-slate-900 dark:text-slate-100 mb-3 flex items-center gap-2">
        <Icons.Image className="h-5 w-5 text-slate-500 dark:text-slate-400" />
        Galeria de Preview
      </h3>
      {hasPreview ? (
        <div className={clsx('grid gap-4 items-start', project.previewImages?.desktop && project.previewImages?.mobile && 'sm:grid-cols-[2fr_1fr]')}>
          {project.previewImages?.desktop && (
            <div className="relative aspect-video rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <div className="absolute inset-0 flex items-center justify-center">
                <Icons.Monitor className="h-12 w-12 text-slate-400 dark:text-slate-500" />
              </div>
              <div className="absolute bottom-2 right-2 flex gap-1">
                <Badge variant="outline" size="sm">Desktop 1280x800</Badge>
              </div>
            </div>
          )}
          {project.previewImages?.mobile && (
            <div className="relative aspect-[9/16] w-full max-w-[180px] mx-auto rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <div className="absolute inset-0 flex items-center justify-center">
                <Icons.Smartphone className="h-12 w-12 text-slate-400 dark:text-slate-500" />
              </div>
              <div className="absolute bottom-2 right-2 flex gap-1">
                <Badge variant="outline" size="sm">Mobile 390x844</Badge>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="text-center py-8 text-slate-500 dark:text-slate-400">
          <Icons.ImageOff className="h-10 w-10 mx-auto mb-2 opacity-50" />
          <p>Nenhum preview disponível</p>
          <p className="text-xs mt-1">Execute o front-end e capture screenshots</p>
        </div>
      )}
      {project.previewUrl && (
        <div className="mt-4 flex items-center gap-2">
          <Button variant="ghost" size="sm" className="gap-2">
            <Icons.Copy className="h-4 w-4" />
            Copiar URL
          </Button>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate flex-1">{project.previewUrl}</span>
        </div>
      )}
    </Card>
  )
}