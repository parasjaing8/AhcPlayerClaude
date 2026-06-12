import React, {useEffect, useRef} from 'react'
import {Animated, StyleSheet, Text, View} from 'react-native'
import FastImage from 'react-native-fast-image'
import type {MediaItem, MediaWithProgress} from '@/types/media'
import {Colors} from '@/constants/colors'
import {FontSize} from '@/constants/typography'
import {Layout} from '@/constants/layout'

interface HeroSectionProps {
  item: MediaItem | MediaWithProgress | null
}

export const HERO_HEIGHT = 400

function mediaTypeLabel(type: string): string {
  if (type === 'movie') return 'Movie'
  if (type === 'series_episode') return 'Series'
  if (type === 'family') return 'Home Video'
  return ''
}

function formatRuntime(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return h > 0 ? `${h}h ${m}m` : `${m}m`
}

export function HeroSection({item}: HeroSectionProps) {
  const fadeAnim = useRef(new Animated.Value(1)).current
  const prevId = useRef<number | null>(null)

  useEffect(() => {
    if (!item || item.id === prevId.current) return
    prevId.current = item.id
    Animated.sequence([
      Animated.timing(fadeAnim, {toValue: 0, duration: 120, useNativeDriver: true}),
      Animated.timing(fadeAnim, {toValue: 1, duration: 280, useNativeDriver: true}),
    ]).start()
  }, [item?.id, fadeAnim])

  const imageUri = item?.backdropPath ?? item?.posterPath ?? null
  const label = item ? mediaTypeLabel(item.mediaType) : ''

  return (
    <View style={styles.hero}>
      {imageUri ? (
        <FastImage
          style={styles.bg}
          source={{uri: imageUri, priority: FastImage.priority.high}}
          resizeMode={FastImage.resizeMode.cover}
        />
      ) : (
        <View style={[styles.bg, {backgroundColor: Colors.secondaryBg}]} />
      )}

      {/* Simulated gradient: full dark + extra left dark + bottom fade */}
      <View style={styles.overlayFull} />
      <View style={styles.overlayLeft} />
      <View style={styles.overlayBottom} />

      <Animated.View style={[styles.content, {opacity: fadeAnim}]}>
        {item ? (
          <>
            <Text style={styles.title} numberOfLines={2}>{item.title}</Text>
            <View style={styles.chips}>
              {item.year ? <Text style={styles.chip}>{item.year}</Text> : null}
              {label ? <Text style={styles.chip}>{label}</Text> : null}
              {item.runtime ? <Text style={styles.chip}>{formatRuntime(item.runtime)}</Text> : null}
            </View>
            {item.overview ? (
              <Text style={styles.overview} numberOfLines={3}>{item.overview}</Text>
            ) : null}
          </>
        ) : (
          <Text style={styles.placeholder}>Browse your library below</Text>
        )}
      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  hero: {
    height: HERO_HEIGHT,
    width: '100%',
    overflow: 'hidden',
    backgroundColor: Colors.primaryBg,
  },
  bg: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
  },
  overlayFull: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(11, 11, 15, 0.52)',
  },
  overlayLeft: {
    position: 'absolute',
    top: 0, left: 0, bottom: 0,
    width: '62%',
    backgroundColor: 'rgba(11, 11, 15, 0.48)',
  },
  overlayBottom: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    height: 100,
    backgroundColor: 'rgba(11, 11, 15, 0.85)',
  },
  content: {
    position: 'absolute',
    bottom: 44,
    left: Layout.marginHorizontal,
    right: '42%',
  },
  title: {
    color: Colors.textPrimary,
    fontSize: FontSize.headingLarge,
    fontWeight: '700',
    lineHeight: 48,
    marginBottom: 12,
  },
  chips: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  chip: {
    color: Colors.textSecondary,
    fontSize: FontSize.caption,
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 4,
    overflow: 'hidden',
  },
  overview: {
    color: Colors.textSecondary,
    fontSize: FontSize.body,
    lineHeight: 24,
  },
  placeholder: {
    color: Colors.textMuted,
    fontSize: FontSize.body,
  },
})
