import React, {useCallback, useEffect, useRef, useState} from 'react'
import {BackHandler, ScrollView, StyleSheet, Text, View} from 'react-native'
import {useNavigation} from '@react-navigation/native'
import type {StackNavigationProp} from '@react-navigation/stack'
import type {RootStackParamList} from '@/types/navigation'
import type {MediaItem, MediaWithProgress} from '@/types/media'
import {mediaRepository} from '@/db/repositories/mediaRepository'
import {watchHistoryRepository} from '@/db/repositories/watchHistoryRepository'
import {useScanStore} from '@/store/scanStore'
import {Colors} from '@/constants/colors'
import {FontSize} from '@/constants/typography'
import {Layout} from '@/constants/layout'
import {MediaRow} from '@/components/common/MediaRow'
import {HeroSection} from '@/components/home/HeroSection'

type Nav = StackNavigationProp<RootStackParamList>

export default function HomeScreen() {
  const navigation = useNavigation<Nav>()
  const {scanning, progress: scanProgress} = useScanStore()
  const [heroItem, setHeroItem] = useState<MediaItem | MediaWithProgress | null>(null)
  const [continueWatching, setContinueWatching] = useState<MediaWithProgress[]>([])
  const [recentlyAdded, setRecentlyAdded] = useState<MediaItem[]>([])
  const [recentMovies, setRecentMovies] = useState<MediaItem[]>([])
  const [recentSeries, setRecentSeries] = useState<MediaItem[]>([])
  const [familyVideos, setFamilyVideos] = useState<MediaItem[]>([])
  const heroInitialized = useRef(false)

  const loadData = useCallback(() => {
    try {
      const cw = mediaRepository.getRecentWithProgress(10)
      const added = mediaRepository.getRecentlyAdded(20)
      const movies = mediaRepository.getByType('movie', 20)
      const series = mediaRepository.getByType('series_episode', 20)
      const family = mediaRepository.getByType('family', 20)
      setContinueWatching(cw)
      setRecentlyAdded(added)
      setRecentMovies(movies)
      setRecentSeries(series)
      setFamilyVideos(family)
      if (!heroInitialized.current) {
        const first = cw[0] ?? movies[0] ?? added[0] ?? family[0] ?? null
        if (first) { setHeroItem(first); heroInitialized.current = true }
      }
    } catch {}
  }, [])

  useEffect(() => { loadData() }, [loadData])

  useEffect(() => {
    if (!scanning) loadData()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scanning])

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => false)
    return () => sub.remove()
  }, [])

  const handleContinue = useCallback((item: MediaItem | MediaWithProgress) => {
    const wp = item as MediaWithProgress
    navigation.navigate('Player', {
      mediaId: item.id,
      filepath: item.filepath,
      title: item.title,
      startPositionMs: wp.positionMs ?? 0,
    })
  }, [navigation])

  const handleRecentPress = useCallback((item: MediaItem | MediaWithProgress) => {
    if (item.mediaType === 'movie') {
      navigation.navigate('MovieDetail', {mediaId: item.id})
    } else if (item.mediaType === 'series_episode') {
      navigation.navigate('SeriesDetail', {seriesTitle: item.title})
    } else {
      let startMs = 0
      try {
        const h = watchHistoryRepository.get(item.id)
        if (h && h.positionMs > 0 && h.positionMs < h.durationMs * 0.95) startMs = h.positionMs
      } catch {}
      navigation.navigate('Player', {
        mediaId: item.id, filepath: item.filepath, title: item.title, startPositionMs: startMs,
      })
    }
  }, [navigation])

  const handleMoviePress = useCallback((item: MediaItem | MediaWithProgress) => {
    navigation.navigate('MovieDetail', {mediaId: item.id})
  }, [navigation])

  const handleSeriesPress = useCallback((item: MediaItem | MediaWithProgress) => {
    navigation.navigate('SeriesDetail', {seriesTitle: item.title})
  }, [navigation])

  const handleFamilyPress = useCallback((item: MediaItem | MediaWithProgress) => {
    let startMs = 0
    try {
      const h = watchHistoryRepository.get(item.id)
      if (h && h.positionMs > 0 && h.positionMs < h.durationMs * 0.95) startMs = h.positionMs
    } catch {}
    navigation.navigate('Player', {
      mediaId: item.id, filepath: item.filepath, title: item.title, startPositionMs: startMs,
    })
  }, [navigation])

  const isEmpty = continueWatching.length === 0 && recentMovies.length === 0 &&
    recentSeries.length === 0 && familyVideos.length === 0

  const firstRowHasItems = continueWatching.length > 0

  return (
    <View style={styles.root}>
      <HeroSection item={heroItem} />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}>

        {scanning && (
          <View style={styles.scanBanner}>
            <Text style={styles.scanBannerText}>
              {scanProgress
                ? `Scanning library… ${scanProgress.scanned} files found`
                : 'Connecting to library…'}
            </Text>
          </View>
        )}

        {isEmpty && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyHeading}>Your library is empty</Text>
            <Text style={styles.emptyBody}>
              Go to Settings to configure your AiHomeCloud source and scan your media.
            </Text>
          </View>
        )}

        <MediaRow
          title="Continue Watching"
          items={continueWatching}
          cardWidth={Layout.cardWidthContinue}
          cardHeight={Layout.cardHeightContinue}
          onItemPress={handleContinue}
          onItemFocus={setHeroItem}
          firstCardFocus={continueWatching.length > 0}
        />

        <MediaRow
          title="Recently Added"
          items={recentlyAdded}
          cardWidth={Layout.cardWidthMovie}
          cardHeight={Layout.cardHeightMovie}
          onItemPress={handleRecentPress}
          onItemFocus={setHeroItem}
          firstCardFocus={!firstRowHasItems && recentlyAdded.length > 0}
        />

        <MediaRow
          title="Movies"
          items={recentMovies}
          cardWidth={Layout.cardWidthMovie}
          cardHeight={Layout.cardHeightMovie}
          onItemPress={handleMoviePress}
          onItemFocus={setHeroItem}
          firstCardFocus={!firstRowHasItems && recentlyAdded.length === 0 && recentMovies.length > 0}
          emptyText="No movies scanned yet."
        />

        <MediaRow
          title="Series"
          items={recentSeries}
          cardWidth={Layout.cardWidthMovie}
          cardHeight={Layout.cardHeightMovie}
          onItemPress={handleSeriesPress}
          onItemFocus={setHeroItem}
          firstCardFocus={false}
          emptyText="No series episodes scanned yet."
        />

        <MediaRow
          title="Family Videos"
          items={familyVideos}
          cardWidth={Layout.cardWidthFamily}
          cardHeight={Layout.cardHeightFamily}
          onItemPress={handleFamilyPress}
          onItemFocus={setHeroItem}
          firstCardFocus={false}
        />
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: Colors.primaryBg},
  scroll: {flex: 1},
  container: {
    paddingLeft: Layout.marginHorizontal,
    paddingTop: 24,
    paddingBottom: 64,
  },
  scanBanner: {
    backgroundColor: Colors.secondaryBg,
    borderLeftWidth: 3,
    borderLeftColor: Colors.accent,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 6,
    marginBottom: 24,
    alignSelf: 'flex-start',
  },
  scanBannerText: {color: Colors.textSecondary, fontSize: FontSize.small},
  emptyState: {marginBottom: 48, maxWidth: 560},
  emptyHeading: {color: Colors.textPrimary, fontSize: FontSize.sectionTitle, fontWeight: '700', marginBottom: 12},
  emptyBody: {color: Colors.textSecondary, fontSize: FontSize.body, lineHeight: 24},
})
