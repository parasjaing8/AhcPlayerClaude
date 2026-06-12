import type {MediaItem, Series, Episode} from './media'

export type RootStackParamList = {
  SourceSetup: undefined
  Main: undefined
  Player: {
    mediaId: number
    filepath: string
    title: string
    startPositionMs?: number
  }
  MovieDetail: {mediaId: number}
  SeriesDetail: {seriesTitle: string}
  FamilyFolder: {folderPath: string; folderName: string}
}

export type MainTabParamList = {
  Home: undefined
  Movies: undefined
  Series: undefined
  FamilyVideos: undefined
  History: undefined
  Search: undefined
  Settings: undefined
}

export type SettingsStackParamList = {
  SettingsMain: undefined
  SourcesSettings: undefined
  PlaybackSettings: undefined
  SubtitlesSettings: undefined
  About: undefined
}

// Silence unused import warnings until screens are created
export type _MediaItem = MediaItem
export type _Series = Series
export type _Episode = Episode
