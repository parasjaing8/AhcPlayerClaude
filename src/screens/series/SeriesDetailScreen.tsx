import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react'
import {Animated, BackHandler, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native'
import FastImage from 'react-native-fast-image'
import type {StackNavigationProp} from '@react-navigation/stack'
import type {RouteProp} from '@react-navigation/native'
import type {RootStackParamList} from '@/types/navigation'
import type {MediaItem} from '@/types/media'
import {seriesRepository} from '@/db/repositories/seriesRepository'
import {watchHistoryRepository} from '@/db/repositories/watchHistoryRepository'
import {parseFilename} from '@/services/scanner/fileClassifier'
import {Colors} from '@/constants/colors'
import {FontSize} from '@/constants/typography'
import {Layout} from '@/constants/layout'
import {TVButton} from '@/components/common/TVButton'

type Props = {
  navigation: StackNavigationProp<RootStackParamList, 'SeriesDetail'>
  route: RouteProp<RootStackParamList, 'SeriesDetail'>
}

interface ParsedEpisode {
  item: MediaItem
  season: number
  episode: number
}

function parseEpisodes(items: MediaItem[]): ParsedEpisode[] {
  return items
    .map(item => {
      const p = parseFilename(item.filename)
      return {item, season: p.season ?? 1, episode: p.episode ?? 0}
    })
    .sort((a, b) => a.season !== b.season ? a.season - b.season : a.episode - b.episode)
}

// Module-level episode card to satisfy New Architecture Animated rules
function EpisodeCard({ep, onPress, hasTVPreferredFocus}: {
  ep: ParsedEpisode
  onPress: () => void
  hasTVPreferredFocus?: boolean
}) {
  const focusAnim = useRef(new Animated.Value(0)).current
  const scaleAnim = useRef(new Animated.Value(1)).current

  const handleFocus = () => {
    Animated.spring(focusAnim, {toValue: 1, useNativeDriver: false, speed: 60, bounciness: 0}).start()
    Animated.spring(scaleAnim, {toValue: 1.04, useNativeDriver: false, speed: 60, bounciness: 0}).start()
  }
  const handleBlur = () => {
    Animated.spring(focusAnim, {toValue: 0, useNativeDriver: false, speed: 60, bounciness: 0}).start()
    Animated.spring(scaleAnim, {toValue: 1, useNativeDriver: false, speed: 60, bounciness: 0}).start()
  }

  const borderColor = focusAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [Colors.transparent, Colors.focusBorder],
  })

  const history = useMemo(() => {
    try { return watchHistoryRepository.get(ep.item.id) } catch { return null }
  }, [ep.item.id])

  const progress = history && history.durationMs > 0
    ? Math.min(history.positionMs / history.durationMs, 1) : 0

  return (
    <Pressable onPress={onPress} onFocus={handleFocus} onBlur={handleBlur}
      isTVSelectable focusable hasTVPreferredFocus={hasTVPreferredFocus}>
      <Animated.View style={[styles.epCard, {borderColor, transform: [{scale: scaleAnim}]}]}>
        <Text style={styles.epNum}>E{String(ep.episode).padStart(2, '0')}</Text>
        <Text style={styles.epTitle} numberOfLines={2}>
          {ep.item.filename.replace(/\.[^.]+$/, '').replace(/[._]/g, ' ')}
        </Text>
        {progress > 0 && (
          <View style={styles.epProgress}>
            <View style={[styles.epProgressFill, {width: `${progress * 100}%`}]} />
          </View>
        )}
      </Animated.View>
    </Pressable>
  )
}

export default function SeriesDetailScreen({navigation, route}: Props) {
  const {seriesTitle} = route.params
  const [episodes, setEpisodes] = useState<ParsedEpisode[]>([])
  const [selectedSeason, setSelectedSeason] = useState(1)
  const [stub, setStub] = useState<{posterPath: string | null; backdropPath: string | null; overview: string | null; episodeCount: number}>({
    posterPath: null, backdropPath: null, overview: null, episodeCount: 0,
  })

  useEffect(() => {
    try {
      const items = seriesRepository.getEpisodes(seriesTitle)
      const parsed = parseEpisodes(items)
      setEpisodes(parsed)

      const allShows = seriesRepository.getAll()
      const found = allShows.find(s => s.showTitle === seriesTitle)
      if (found) setStub({
        posterPath: found.posterPath,
        backdropPath: found.backdropPath,
        overview: found.overview,
        episodeCount: found.episodeCount,
      })
      if (parsed.length > 0) setSelectedSeason(parsed[0].season)
    } catch {}
  }, [seriesTitle])

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      navigation.goBack(); return true
    })
    return () => sub.remove()
  }, [navigation])

  const seasons = useMemo(() => [...new Set(episodes.map(e => e.season))].sort((a, b) => a - b), [episodes])
  const seasonEpisodes = useMemo(() => episodes.filter(e => e.season === selectedSeason), [episodes, selectedSeason])

  const handlePlay = useCallback((ep: ParsedEpisode, startMs = 0) => {
    navigation.navigate('Player', {
      mediaId: ep.item.id,
      filepath: ep.item.filepath,
      title: `${seriesTitle} · S${String(ep.season).padStart(2,'0')}E${String(ep.episode).padStart(2,'0')}`,
      startPositionMs: startMs,
    })
  }, [navigation, seriesTitle])

  const nextUnwatched = useMemo(() => episodes.find(ep => {
    try {
      const h = watchHistoryRepository.get(ep.item.id)
      return !h || h.positionMs < (h.durationMs ?? 0) * 0.95
    } catch { return true }
  }), [episodes])

  return (
    <View style={styles.root}>
      {stub.backdropPath ? (
        <FastImage style={styles.backdrop} source={{uri: stub.backdropPath, priority: FastImage.priority.high}} resizeMode={FastImage.resizeMode.cover} />
      ) : (
        <View style={[styles.backdrop, {backgroundColor: Colors.secondaryBg}]} />
      )}
      <View style={styles.scrim} />

      <View style={styles.content}>
        {/* Left panel */}
        <View style={styles.left}>
          <Text style={styles.showTitle} numberOfLines={2}>{seriesTitle}</Text>
          <Text style={styles.meta}>{stub.episodeCount} episodes · {seasons.length} season{seasons.length !== 1 ? 's' : ''}</Text>
          {stub.overview ? <Text style={styles.overview} numberOfLines={4}>{stub.overview}</Text> : null}
          <View style={styles.leftButtons}>
            {nextUnwatched && (
              <TVButton label="Play Next" onPress={() => handlePlay(nextUnwatched)} variant="primary" hasTVPreferredFocus style={styles.btn} />
            )}
            <TVButton label="Back" onPress={() => navigation.goBack()} variant="ghost" style={styles.btn} />
          </View>
        </View>

        {/* Right panel: season tabs + episode scroll */}
        <View style={styles.right}>
          {/* Season tabs */}
          {seasons.length > 1 && (
            <View style={styles.seasonTabs}>
              {seasons.map(s => (
                <TVButton
                  key={s}
                  label={`S${s}`}
                  onPress={() => setSelectedSeason(s)}
                  variant={selectedSeason === s ? 'primary' : 'secondary'}
                  style={styles.seasonBtn}
                />
              ))}
            </View>
          )}
          {/* Episodes */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.epRow}>
            {seasonEpisodes.map((ep, idx) => (
              <EpisodeCard
                key={ep.item.id}
                ep={ep}
                onPress={() => handlePlay(ep)}
                hasTVPreferredFocus={idx === 0 && seasons.length <= 1}
              />
            ))}
          </ScrollView>
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: Colors.primaryBg},
  backdrop: {position: 'absolute', top: 0, left: 0, right: 0, bottom: 0},
  scrim: {position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.68)'},
  content: {
    flex: 1, flexDirection: 'row', alignItems: 'flex-end',
    paddingHorizontal: Layout.marginHorizontal, paddingBottom: 72, paddingTop: 80,
  },
  left: {width: 460, paddingRight: 48},
  showTitle: {color: Colors.textPrimary, fontSize: FontSize.headingLarge, fontWeight: '700', lineHeight: 48, marginBottom: 10},
  meta: {color: Colors.textSecondary, fontSize: FontSize.body, marginBottom: 12},
  overview: {color: Colors.textSecondary, fontSize: FontSize.body, lineHeight: 26, marginBottom: 28},
  leftButtons: {flexDirection: 'row', gap: 12},
  btn: {minWidth: 160},
  right: {flex: 1},
  seasonTabs: {flexDirection: 'row', gap: 8, marginBottom: 16},
  seasonBtn: {paddingHorizontal: 16, paddingVertical: 8, minHeight: 36, minWidth: 56},
  epRow: {gap: 12, paddingRight: 16},
  epCard: {
    width: 200, height: 120, backgroundColor: Colors.cardBg, borderRadius: Layout.borderRadiusCard,
    borderWidth: Layout.focusBorderWidth, borderColor: Colors.transparent,
    padding: 14, justifyContent: 'space-between',
  },
  epNum: {color: Colors.accent, fontSize: FontSize.caption, fontWeight: '700'},
  epTitle: {color: Colors.textSecondary, fontSize: FontSize.small, flex: 1, marginTop: 4},
  epProgress: {height: 3, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 2, marginTop: 8},
  epProgressFill: {height: '100%', backgroundColor: Colors.accent, borderRadius: 2},
})
