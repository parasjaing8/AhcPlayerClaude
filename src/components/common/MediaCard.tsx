import React, {useRef} from 'react'
import {Animated, Pressable, StyleSheet, Text, View} from 'react-native'
import FastImage from 'react-native-fast-image'
import {Colors} from '@/constants/colors'
import {Layout} from '@/constants/layout'
import {FontSize} from '@/constants/typography'
import type {MediaItem, MediaWithProgress} from '@/types/media'

interface MediaCardProps {
  item: MediaItem | MediaWithProgress
  width: number
  height: number
  onPress: () => void
  onFocus?: () => void
  hasTVPreferredFocus?: boolean
}

function hasProgress(item: MediaItem | MediaWithProgress): item is MediaWithProgress {
  return 'positionMs' in item && (item as MediaWithProgress).positionMs != null
}

export function MediaCard({item, width, height, onPress, onFocus, hasTVPreferredFocus}: MediaCardProps) {
  const focusAnim = useRef(new Animated.Value(0)).current
  const scaleAnim = useRef(new Animated.Value(1)).current

  const handleFocus = () => {
    Animated.spring(focusAnim, {toValue: 1, useNativeDriver: false, speed: 50, bounciness: 2}).start()
    Animated.spring(scaleAnim, {toValue: 1.08, useNativeDriver: false, speed: 50, bounciness: 2}).start()
    onFocus?.()
  }

  const handleBlur = () => {
    Animated.spring(focusAnim, {toValue: 0, useNativeDriver: false, speed: 60, bounciness: 0}).start()
    Animated.spring(scaleAnim, {toValue: 1, useNativeDriver: false, speed: 60, bounciness: 0}).start()
  }

  const borderColor = focusAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [Colors.transparent, Colors.focusBorder],
  })

  const glowOpacity = focusAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.3],
  })

  const overlayOpacity = focusAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.15],
  })

  const progressPct = hasProgress(item) && item.durationMs
    ? Math.min((item.positionMs ?? 0) / item.durationMs, 1)
    : 0

  return (
    <Pressable
      onPress={onPress}
      onFocus={handleFocus}
      onBlur={handleBlur}
      isTVSelectable
      focusable
      hasTVPreferredFocus={hasTVPreferredFocus}>
      {/* Glow halo behind card */}
      <Animated.View style={[styles.glowHalo, {width: width + 16, height: height + 16, opacity: glowOpacity}]} pointerEvents="none" />
      <Animated.View style={[styles.card, {width, borderColor, transform: [{scale: scaleAnim}]}]}>
        {/* Poster */}
        <View style={[styles.poster, {height}]}>
          {item.posterPath ? (
            <FastImage
              style={styles.image}
              source={{uri: item.posterPath, priority: FastImage.priority.normal}}
              resizeMode={FastImage.resizeMode.cover}
            />
          ) : (
            <View style={styles.placeholder}>
              <Text style={styles.placeholderText} numberOfLines={2}>{item.title}</Text>
            </View>
          )}
          {/* Focus color overlay */}
          <Animated.View style={[styles.focusOverlay, {opacity: overlayOpacity}]} pointerEvents="none" />
          {progressPct > 0 && (
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, {width: `${progressPct * 100}%`}]} />
            </View>
          )}
        </View>
        {/* Title */}
        <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
        {item.year && <Text style={styles.year}>{item.year}</Text>}
      </Animated.View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  glowHalo: {
    position: 'absolute',
    top: -8,
    left: -8,
    borderRadius: Layout.borderRadiusCard + 8,
    backgroundColor: Colors.accent,
  },
  card: {
    borderRadius: Layout.borderRadiusCard,
    borderWidth: Layout.focusBorderWidth,
    borderColor: Colors.transparent,
    overflow: 'visible',
  },
  poster: {
    borderRadius: Layout.borderRadiusCard,
    overflow: 'hidden',
    backgroundColor: Colors.cardBg,
  },
  focusOverlay: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: Colors.accent,
    borderRadius: Layout.borderRadiusCard,
  },
  image: {width: '100%', height: '100%'},
  placeholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 12,
    backgroundColor: Colors.cardBg,
  },
  placeholderText: {
    color: Colors.textSecondary,
    fontSize: FontSize.caption,
    textAlign: 'center',
  },
  progressBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.accent,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: FontSize.caption,
    fontWeight: '600',
    marginTop: 8,
    paddingHorizontal: 2,
  },
  year: {
    color: Colors.textMuted,
    fontSize: FontSize.small,
    marginTop: 2,
    paddingHorizontal: 2,
  },
})
