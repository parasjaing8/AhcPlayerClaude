export type MediaType = 'movie' | 'series_episode' | 'family'

export interface MediaItem {
  id: number
  filepath: string
  filename: string
  title: string
  year: number | null
  mediaType: MediaType
  sourceId: number
  runtime: number | null
  overview: string | null
  posterPath: string | null
  backdropPath: string | null
  tmdbId: number | null
  addedAt: string
  updatedAt: string
}

export interface Series {
  id: number
  title: string
  posterPath: string | null
  backdropPath: string | null
  overview: string | null
  tmdbId: number | null
}

export interface Episode {
  id: number
  seriesId: number
  seasonNumber: number
  episodeNumber: number
  title: string | null
  filepath: string
  runtime: number | null
}

export interface WatchHistory {
  id: number
  mediaId: number
  positionMs: number
  durationMs: number
  updatedAt: string
}

export interface MediaWithProgress extends MediaItem {
  positionMs?: number
  durationMs?: number
  remainingMs?: number
}

export interface FamilyFolder {
  name: string
  path: string
  thumbnailPath: string | null
  itemCount: number
}

export interface FileEntry {
  name: string
  path: string
  isDirectory: boolean
  size?: number
  modifiedAt?: string
}
