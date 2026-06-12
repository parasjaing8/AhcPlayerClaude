import React, {useCallback, useEffect, useRef, useState} from 'react'
import {BackHandler, ScrollView, StyleSheet, Text, TextInput, View} from 'react-native'
import {useNavigation} from '@react-navigation/native'
import type {StackNavigationProp} from '@react-navigation/stack'
import type {RootStackParamList} from '@/types/navigation'
import {Colors} from '@/constants/colors'
import {FontSize} from '@/constants/typography'
import {Layout} from '@/constants/layout'
import {TVButton} from '@/components/common/TVButton'
import {useSourceStore} from '@/store/sourceStore'
import {useScanStore} from '@/store/scanStore'
import {useEnrichStore} from '@/store/enrichStore'
import {MediaScanner} from '@/services/scanner/MediaScanner'

type Nav = StackNavigationProp<RootStackParamList>

export default function SettingsScreen() {
  const navigation = useNavigation<Nav>()
  const {host, sourceType, reset: resetSource} = useSourceStore()
  const {scanning, progress: scanProgress, startScan, lastScanAt, lastScanCount} = useScanStore()
  const {enriching, progress: enrichProgress, tmdbKey, setTMDBKey, startEnrich} = useEnrichStore()
  const [health, setHealth] = useState<string | null>(null)
  const [keyFocused, setKeyFocused] = useState(false)
  const keyRef = useRef<TextInput>(null)

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => false)
    return () => sub.remove()
  }, [])

  const handleChangeSource = useCallback(() => {
    resetSource()
    navigation.navigate('SourceSetup')
  }, [resetSource, navigation])

  const checkHealth = useCallback(async () => {
    if (!host) return
    setHealth('checking…')
    const scanner = new MediaScanner(host, 1)
    const status = await scanner.healthCheck()
    setHealth(status)
  }, [host])

  const handleScan = useCallback(() => {
    if (!host || scanning) return
    startScan(host, 1)
  }, [host, scanning, startScan])

  const scanLabel = () => {
    if (scanning && scanProgress) return `Scanning… ${scanProgress.scanned} files`
    if (scanning) return 'Connecting…'
    return 'Rescan Library'
  }

  const enrichLabel = () => {
    if (enriching && enrichProgress)
      return `Enriching… ${enrichProgress.processed}/${enrichProgress.total}`
    if (enriching) return 'Starting…'
    return 'Fetch Metadata (TMDB)'
  }

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Settings</Text>

      {/* Source section */}
      <Text style={styles.sectionTitle}>Source</Text>
      <Text style={styles.meta}>{sourceType?.toUpperCase()} · {host || 'not configured'}</Text>
      {lastScanAt && (
        <Text style={styles.meta}>
          Last scan: {new Date(lastScanAt).toLocaleString()} · {lastScanCount} files
        </Text>
      )}
      {scanProgress?.error && <Text style={styles.error}>{scanProgress.error}</Text>}
      {scanProgress?.phase === 'done' && !scanProgress.error && (
        <Text style={styles.success}>Scan done — {scanProgress.inserted} files indexed</Text>
      )}

      <View style={styles.row}>
        {sourceType === 'smb' && (
          <TVButton label="Check Connection" onPress={checkHealth} variant="secondary" hasTVPreferredFocus style={styles.btn} />
        )}
        {sourceType === 'smb' && (
          <TVButton label={scanLabel()} onPress={handleScan} variant={scanning ? 'ghost' : 'primary'} isFocusable={!scanning} style={styles.btn} />
        )}
      </View>
      {health && (
        <Text style={[styles.meta, health === 'ONLINE' ? styles.online : styles.offline]}>{health}</Text>
      )}

      <View style={[styles.row, {marginTop: 20}]}>
        <TVButton label="Change Source" onPress={handleChangeSource} variant="ghost" style={styles.btn} />
      </View>

      {/* TMDB section */}
      <Text style={[styles.sectionTitle, {marginTop: 32}]}>Metadata (TMDB)</Text>
      <Text style={styles.meta}>Fetches posters, overviews, and IDs for your library.</Text>

      <View style={styles.fieldWrap}>
        <Text style={styles.fieldLabel}>TMDB API Key</Text>
        <TextInput
          ref={keyRef}
          style={[styles.input, keyFocused && styles.inputFocused]}
          value={tmdbKey}
          onChangeText={setTMDBKey}
          placeholder="Paste your v3 auth key here"
          placeholderTextColor={Colors.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
          onFocus={() => setKeyFocused(true)}
          onBlur={() => setKeyFocused(false)}
        />
      </View>

      {enrichProgress?.phase === 'done' && (
        <Text style={styles.success}>
          Done — {enrichProgress.enriched}/{enrichProgress.processed} matched
        </Text>
      )}
      {enrichProgress?.error && <Text style={styles.error}>{enrichProgress.error}</Text>}

      <View style={styles.row}>
        <TVButton
          label={enrichLabel()}
          onPress={startEnrich}
          variant={enriching || !tmdbKey ? 'ghost' : 'primary'}
          isFocusable={!enriching && !!tmdbKey}
          style={styles.btn}
        />
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  scroll: {flex: 1, backgroundColor: Colors.primaryBg},
  container: {padding: Layout.marginHorizontal, paddingTop: Layout.marginVertical, paddingBottom: 64},
  title: {color: Colors.textPrimary, fontSize: FontSize.headingMedium, fontWeight: '700', marginBottom: 24},
  sectionTitle: {color: Colors.textSecondary, fontSize: FontSize.small, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8},
  meta: {color: Colors.textMuted, fontSize: FontSize.small, marginBottom: 4},
  row: {flexDirection: 'row', gap: 16, marginTop: 12, flexWrap: 'wrap'},
  btn: {minWidth: 220},
  error: {color: Colors.error, fontSize: FontSize.small, marginTop: 8},
  success: {color: Colors.success, fontSize: FontSize.small, marginTop: 8},
  online: {color: Colors.success},
  offline: {color: Colors.error},
  fieldWrap: {marginTop: 12, marginBottom: 4},
  fieldLabel: {color: Colors.textSecondary, fontSize: FontSize.small, marginBottom: 6, fontWeight: '500'},
  input: {
    backgroundColor: Colors.cardBg, color: Colors.textPrimary, fontSize: FontSize.body,
    paddingHorizontal: 16, paddingVertical: 12, borderRadius: 8,
    borderWidth: 2, borderColor: 'rgba(255,255,255,0.08)', maxWidth: 480,
  },
  inputFocused: {borderColor: Colors.focusBorder},
})
