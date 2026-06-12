import React, {useCallback, useEffect, useRef, useState} from 'react'
import {Animated, BackHandler, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native'
import type {StackNavigationProp} from '@react-navigation/stack'
import type {RouteProp} from '@react-navigation/native'
import type {RootStackParamList} from '@/types/navigation'
import {watchHistoryRepository} from '@/db/repositories/watchHistoryRepository'
import {useSourceStore} from '@/store/sourceStore'
import {AHC_BRIDGE_PORT} from '@/services/smb/SMBProvider'
import {Colors} from '@/constants/colors'
import {FontSize} from '@/constants/typography'
import {Layout} from '@/constants/layout'

// Named export — .default is undefined on this library version
const {VLCPlayer} = require('react-native-vlc-media-player')

type Props = {
  navigation: StackNavigationProp<RootStackParamList, 'Player'>
  route: RouteProp<RootStackParamList, 'Player'>
}

const HIDE_DELAY = Layout.overlayFadeTimeout  // 5000ms
const SAVE_INTERVAL_MS = 10000
const SPEED_OPTIONS = [0.5, 0.75, 1.0, 1.25, 1.5, 2.0]

function formatTime(ms: number): string {
  const s = Math.floor(ms / 1000)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  const mm = String(m).padStart(2, '0')
  const ss = String(sec).padStart(2, '0')
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}

export default function PlayerScreen({navigation, route}: Props) {
  const {mediaId, filepath, title, startPositionMs = 0} = route.params
  const {sourceType, host} = useSourceStore()

  const vlcRef = useRef<any>(null)
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastSaveMs = useRef(0)
  const durationRef = useRef(0)
  const positionRef = useRef(startPositionMs)
  const seekedRef = useRef(false)
  const controlsOpacity = useRef(new Animated.Value(1)).current
  const [paused, setPaused] = useState(false)
  const [currentMs, setCurrentMs] = useState(startPositionMs)
  const [durationMs, setDurationMs] = useState(0)
  const [buffering, setBuffering] = useState(true)
  const [rate, setRate] = useState(1.0)
  const [speedPickerVisible, setSpeedPickerVisible] = useState(false)

  // Build stream URI
  const uri = (() => {
    if (sourceType === 'smb' && host) {
      return `http://${host}:${AHC_BRIDGE_PORT}/api/stream?path=${encodeURIComponent(filepath)}`
    }
    return filepath.startsWith('/') ? `file://${filepath}` : filepath
  })()

  const savePosition = useCallback(() => {
    if (mediaId && durationRef.current > 0) {
      try {
        watchHistoryRepository.upsert(mediaId, positionRef.current, durationRef.current)
      } catch {}
    }
  }, [mediaId])

  const showControls = useCallback(() => {
    if (hideTimer.current) clearTimeout(hideTimer.current)
    Animated.timing(controlsOpacity, {toValue: 1, duration: 150, useNativeDriver: true}).start()
    hideTimer.current = setTimeout(() => {
      setSpeedPickerVisible(false)
      Animated.timing(controlsOpacity, {toValue: 0.08, duration: 400, useNativeDriver: true}).start()
    }, HIDE_DELAY)
  }, [controlsOpacity])

  const togglePause = useCallback(() => {
    setPaused(p => !p)
    showControls()
  }, [showControls])

  const seekBy = useCallback((deltaMs: number) => {
    if (durationRef.current <= 0) return
    const next = Math.max(0, Math.min(positionRef.current + deltaMs, durationRef.current))
    const fraction = next / durationRef.current
    vlcRef.current?.seek(fraction)
    setCurrentMs(next)
    positionRef.current = next
    showControls()
  }, [showControls])

  const handleExit = useCallback(() => {
    savePosition()
    navigation.goBack()
  }, [savePosition, navigation])

  const toggleSpeedPicker = useCallback(() => {
    setSpeedPickerVisible(v => !v)
    showControls()
  }, [showControls])

  const selectSpeed = useCallback((s: number) => {
    setRate(s)
    setSpeedPickerVisible(false)
    showControls()
  }, [showControls])

  useEffect(() => {
    showControls()
    return () => {
      if (hideTimer.current) clearTimeout(hideTimer.current)
      savePosition()
    }
  }, [])  // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      handleExit()
      return true
    })
    return () => sub.remove()
  }, [handleExit])

  const handleProgress = useCallback((e: {currentTime: number; duration: number}) => {
    const {currentTime, duration} = e
    durationRef.current = duration
    setDurationMs(duration)
    setBuffering(false)

    // On first progress event with valid duration, seek to resume position
    if (!seekedRef.current && startPositionMs > 0 && duration > 0) {
      seekedRef.current = true
      const fraction = Math.min(startPositionMs / duration, 0.99)
      vlcRef.current?.seek(fraction)
      positionRef.current = startPositionMs
      setCurrentMs(startPositionMs)
      return
    }

    setCurrentMs(currentTime)
    positionRef.current = currentTime

    if (currentTime - lastSaveMs.current > SAVE_INTERVAL_MS && duration > 0) {
      lastSaveMs.current = currentTime
      try { watchHistoryRepository.upsert(mediaId, currentTime, duration) } catch {}
    }
  }, [mediaId, startPositionMs])

  const handleEnd = useCallback(() => {
    try { watchHistoryRepository.markComplete(mediaId) } catch {}
    navigation.goBack()
  }, [mediaId, navigation])

  const progressPct = durationMs > 0 ? (currentMs / durationMs) * 100 : 0

  const speedLabel = rate === 1.0 ? '1×' : `${rate}×`

  return (
    <View style={styles.root}>
      <VLCPlayer
        ref={vlcRef}
        style={styles.video}
        source={{
          uri,
          hwDecoderEnabled: 1,
          hwDecoderForced: 0,
          networkCachingMs: 3000,
          initOptions: startPositionMs > 0
            ? [`--start-time=${Math.floor(startPositionMs / 1000)}`]
            : [],
        }}
        paused={paused}
        rate={rate}
        onProgress={handleProgress}
        onEnd={handleEnd}
        onBuffering={({bufferRate}: {bufferRate: number}) => setBuffering(bufferRate < 100)}
        onPlaying={() => { setBuffering(false) }}
        onPaused={() => setBuffering(false)}
        resizeMode="contain"
      />

      {buffering && (
        <View style={styles.bufferingOverlay} pointerEvents="none">
          <Text style={styles.bufferingText}>Buffering…</Text>
        </View>
      )}

      {/* Controls always rendered — opacity dims after idle timeout so D-pad focus always works */}
      <Animated.View style={[styles.controls, {opacity: controlsOpacity}]}>
        {/* Top bar */}
        <View style={styles.topBar} pointerEvents="none">
          <Text style={styles.titleText} numberOfLines={1}>{title}</Text>
        </View>

        {/* Speed picker */}
        {speedPickerVisible && (
          <View style={styles.speedPicker}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.speedList}>
              {SPEED_OPTIONS.map(s => (
                <SpeedBtn
                  key={s}
                  label={s === 1.0 ? '1×' : `${s}×`}
                  active={rate === s}
                  onPress={() => selectSpeed(s)}
                />
              ))}
            </ScrollView>
          </View>
        )}

        {/* Bottom bar */}
        <View style={styles.bottomBar}>
          <View style={styles.seekBar} pointerEvents="none">
            <View style={[styles.seekFill, {width: `${progressPct}%`}]} />
            <View style={[styles.seekThumb, {left: `${progressPct}%`}]} />
          </View>

          <View style={styles.timeRow} pointerEvents="none">
            <Text style={styles.timeText}>{formatTime(currentMs)}</Text>
            <Text style={styles.timeText}>{formatTime(durationMs)}</Text>
          </View>

          <View style={styles.btnRow}>
            <ControlBtn label="−10s" onPress={() => seekBy(-10000)} onFocus={showControls} />
            <ControlBtn
              label={paused ? '▶' : '⏸'}
              onPress={togglePause}
              onFocus={showControls}
              hasTVPreferredFocus
            />
            <ControlBtn label="+10s" onPress={() => seekBy(10000)} onFocus={showControls} />
            <ControlBtn label={speedLabel} onPress={toggleSpeedPicker} onFocus={showControls} active={rate !== 1.0} />
            <ControlBtn label="✕ Exit" onPress={handleExit} onFocus={showControls} />
          </View>
        </View>
      </Animated.View>
    </View>
  )
}

function ControlBtn({label, onPress, onFocus: onFocusProp, hasTVPreferredFocus, active}: {
  label: string
  onPress: () => void
  onFocus?: () => void
  hasTVPreferredFocus?: boolean
  active?: boolean
}) {
  const [focused, setFocused] = useState(false)
  return (
    <Pressable
      onPress={onPress}
      onFocus={() => { setFocused(true); onFocusProp?.() }}
      onBlur={() => setFocused(false)}
      isTVSelectable
      focusable
      hasTVPreferredFocus={hasTVPreferredFocus}
      style={[styles.ctrlBtn, focused && styles.ctrlBtnFocused, active && styles.ctrlBtnActive]}>
      <Text style={[styles.ctrlLabel, focused && styles.ctrlLabelFocused]}>{label}</Text>
    </Pressable>
  )
}

function SpeedBtn({label, active, onPress}: {label: string; active: boolean; onPress: () => void}) {
  const [focused, setFocused] = useState(false)
  return (
    <Pressable
      onPress={onPress}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      isTVSelectable
      focusable
      style={[styles.speedBtn, (focused || active) && styles.speedBtnActive]}>
      <Text style={[styles.speedBtnLabel, (focused || active) && styles.speedBtnLabelActive]}>{label}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: Colors.black},
  video: {position: 'absolute', top: 0, left: 0, right: 0, bottom: 0},
  bufferingOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    justifyContent: 'center', alignItems: 'center',
  },
  bufferingText: {color: 'rgba(255,255,255,0.7)', fontSize: FontSize.body},
  controls: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    justifyContent: 'space-between',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  topBar: {
    paddingHorizontal: Layout.marginHorizontal,
    paddingTop: 40,
    paddingBottom: 16,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  titleText: {color: Colors.textPrimary, fontSize: FontSize.sectionTitle, fontWeight: '600'},
  speedPicker: {
    alignSelf: 'center',
    backgroundColor: 'rgba(0,0,0,0.85)',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 8,
    marginBottom: 8,
  },
  speedList: {gap: 8, paddingHorizontal: 8},
  speedBtn: {
    paddingHorizontal: 20, paddingVertical: 10,
    borderRadius: 8, borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.2)',
    backgroundColor: 'rgba(255,255,255,0.08)',
    minWidth: 72, alignItems: 'center',
  },
  speedBtnActive: {borderColor: Colors.accent, backgroundColor: Colors.accent},
  speedBtnLabel: {color: Colors.textSecondary, fontSize: FontSize.body, fontWeight: '600'},
  speedBtnLabelActive: {color: Colors.white},
  bottomBar: {
    paddingHorizontal: Layout.marginHorizontal,
    paddingBottom: 48,
    backgroundColor: 'rgba(0,0,0,0.7)',
  },
  seekBar: {
    height: 4, backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: 2, marginBottom: 12, position: 'relative',
  },
  seekFill: {height: '100%', backgroundColor: Colors.accent, borderRadius: 2},
  seekThumb: {
    position: 'absolute', top: -6, width: 16, height: 16,
    borderRadius: 8, backgroundColor: Colors.accent, marginLeft: -8,
  },
  timeRow: {flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20},
  timeText: {color: Colors.textSecondary, fontSize: FontSize.caption},
  btnRow: {flexDirection: 'row', gap: 16, justifyContent: 'center'},
  ctrlBtn: {
    paddingHorizontal: 28, paddingVertical: 14,
    borderRadius: Layout.borderRadiusButton,
    borderWidth: 2, borderColor: 'rgba(255,255,255,0.2)',
    backgroundColor: 'rgba(255,255,255,0.08)',
    minWidth: 100, alignItems: 'center',
  },
  ctrlBtnFocused: {borderColor: Colors.accent, backgroundColor: Colors.accent},
  ctrlBtnActive: {borderColor: Colors.accent},
  ctrlLabel: {color: Colors.textSecondary, fontSize: FontSize.body, fontWeight: '600'},
  ctrlLabelFocused: {color: Colors.white},
})
