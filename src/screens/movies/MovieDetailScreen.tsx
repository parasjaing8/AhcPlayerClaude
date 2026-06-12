import React, {useCallback, useEffect, useState} from 'react'
import {BackHandler, StyleSheet, Text, View} from 'react-native'
import FastImage from 'react-native-fast-image'
import type {StackNavigationProp} from '@react-navigation/stack'
import type {RouteProp} from '@react-navigation/native'
import type {RootStackParamList} from '@/types/navigation'
import type {MediaItem} from '@/types/media'
import type {WatchHistory} from '@/types/media'
import {mediaRepository} from '@/db/repositories/mediaRepository'
import {watchHistoryRepository} from '@/db/repositories/watchHistoryRepository'
import {Colors} from '@/constants/colors'
import {FontSize} from '@/constants/typography'
import {Layout} from '@/constants/layout'
import {TVButton} from '@/components/common/TVButton'

type Props = {
  navigation: StackNavigationProp<RootStackParamList, 'MovieDetail'>
  route: RouteProp<RootStackParamList, 'MovieDetail'>
}

function formatRuntime(minutes: number | null): string {
  if (!minutes) return ''
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return h > 0 ? `${h}h ${m}m` : `${m}m`
}

function formatProgress(positionMs: number, durationMs: number): string {
  const pct = Math.round((positionMs / durationMs) * 100)
  const remaining = Math.round((durationMs - positionMs) / 60000)
  return `${pct}% watched · ${remaining}m left`
}

export default function MovieDetailScreen({navigation, route}: Props) {
  const {mediaId} = route.params
  const [item, setItem] = useState<MediaItem | null>(null)
  const [history, setHistory] = useState<WatchHistory | null>(null)

  useEffect(() => {
    try {
      setItem(mediaRepository.getById(mediaId))
      setHistory(watchHistoryRepository.get(mediaId))
    } catch {}
  }, [mediaId])

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      navigation.goBack()
      return true
    })
    return () => sub.remove()
  }, [navigation])

  const handlePlay = useCallback(() => {
    if (!item) return
    navigation.navigate('Player', {
      mediaId: item.id,
      filepath: item.filepath,
      title: item.title,
      startPositionMs: 0,
    })
  }, [item, navigation])

  const handleResume = useCallback(() => {
    if (!item || !history) return
    navigation.navigate('Player', {
      mediaId: item.id,
      filepath: item.filepath,
      title: item.title,
      startPositionMs: history.positionMs,
    })
  }, [item, history, navigation])

  if (!item) {
    return <View style={styles.root} />
  }

  const canResume = history && history.positionMs > 0 && history.positionMs < history.durationMs * 0.95

  return (
    <View style={styles.root}>
      {/* Backdrop */}
      {item.backdropPath ? (
        <FastImage
          style={styles.backdrop}
          source={{uri: item.backdropPath, priority: FastImage.priority.high}}
          resizeMode={FastImage.resizeMode.cover}
        />
      ) : (
        <View style={[styles.backdrop, {backgroundColor: Colors.secondaryBg}]} />
      )}
      {/* Scrim overlay */}
      <View style={styles.scrim} />

      {/* Content */}
      <View style={styles.content}>
        {/* Left panel */}
        <View style={styles.left}>
          <Text style={styles.titleText} numberOfLines={2}>{item.title}</Text>

          <View style={styles.metaRow}>
            {item.year && <Text style={styles.metaChip}>{item.year}</Text>}
            {item.runtime ? <Text style={styles.metaChip}>{formatRuntime(item.runtime)}</Text> : null}
          </View>

          {canResume && history && (
            <Text style={styles.progressText}>
              {formatProgress(history.positionMs, history.durationMs)}
            </Text>
          )}

          {item.overview ? (
            <Text style={styles.overview} numberOfLines={5}>{item.overview}</Text>
          ) : null}

          <View style={styles.buttons}>
            {canResume ? (
              <>
                <TVButton
                  label="Resume"
                  onPress={handleResume}
                  variant="primary"
                  hasTVPreferredFocus
                  style={styles.btn}
                />
                <TVButton
                  label="Play from Start"
                  onPress={handlePlay}
                  variant="secondary"
                  style={styles.btn}
                />
              </>
            ) : (
              <TVButton
                label="Play"
                onPress={handlePlay}
                variant="primary"
                hasTVPreferredFocus
                style={styles.btn}
              />
            )}
            <TVButton
              label="Back"
              onPress={() => navigation.goBack()}
              variant="ghost"
              style={styles.btn}
            />
          </View>
        </View>

        {/* Right: poster */}
        <View style={styles.right}>
          {item.posterPath ? (
            <FastImage
              style={styles.poster}
              source={{uri: item.posterPath, priority: FastImage.priority.high}}
              resizeMode={FastImage.resizeMode.cover}
            />
          ) : (
            <View style={[styles.poster, styles.posterPlaceholder]}>
              <Text style={styles.posterPlaceholderText} numberOfLines={3}>{item.title}</Text>
            </View>
          )}
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: Colors.primaryBg},
  backdrop: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
  },
  scrim: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.65)',
  },
  content: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: Layout.marginHorizontal,
    paddingBottom: 80,
    paddingTop: 80,
  },
  left: {flex: 1, paddingRight: 64},
  titleText: {
    color: Colors.textPrimary,
    fontSize: FontSize.headingLarge,
    fontWeight: '700',
    lineHeight: 48,
    marginBottom: 12,
  },
  metaRow: {flexDirection: 'row', gap: 12, marginBottom: 8},
  metaChip: {
    color: Colors.textSecondary,
    fontSize: FontSize.body,
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 4,
  },
  progressText: {color: Colors.accent, fontSize: FontSize.caption, marginBottom: 12},
  overview: {
    color: Colors.textSecondary,
    fontSize: FontSize.body,
    lineHeight: 26,
    marginBottom: 32,
    maxWidth: 640,
  },
  buttons: {flexDirection: 'row', gap: 16, flexWrap: 'wrap'},
  btn: {minWidth: 160},
  right: {width: 240, alignItems: 'flex-end'},
  poster: {width: 220, height: 330, borderRadius: Layout.borderRadiusCard, overflow: 'hidden'},
  posterPlaceholder: {
    backgroundColor: Colors.cardBg,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  posterPlaceholderText: {color: Colors.textSecondary, fontSize: FontSize.caption, textAlign: 'center'},
})
