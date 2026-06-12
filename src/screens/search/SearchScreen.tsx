import React, {useCallback, useEffect, useRef, useState} from 'react'
import {BackHandler, ScrollView, StyleSheet, Text, TextInput, View} from 'react-native'
import {useFocusEffect, useNavigation} from '@react-navigation/native'
import type {StackNavigationProp} from '@react-navigation/stack'
import type {RootStackParamList} from '@/types/navigation'
import type {MediaItem} from '@/types/media'
import {mediaRepository} from '@/db/repositories/mediaRepository'
import {Colors} from '@/constants/colors'
import {FontSize} from '@/constants/typography'
import {Layout} from '@/constants/layout'
import {MediaRow} from '@/components/common/MediaRow'

type Nav = StackNavigationProp<RootStackParamList>

interface DeduplicatedShow {
  title: string
  posterPath: string | null
  backdropPath: string | null
  overview: string | null
  // Fake MediaItem fields for MediaCard compat
  id: number
  filepath: string
  filename: string
  year: null
  mediaType: 'series_episode'
  sourceId: number
  runtime: null
  tmdbId: null
  addedAt: string
  updatedAt: string
}

function deduplicateSeries(items: MediaItem[]): DeduplicatedShow[] {
  const seen = new Map<string, DeduplicatedShow>()
  for (const item of items) {
    if (item.mediaType !== 'series_episode') continue
    if (!seen.has(item.title)) {
      seen.set(item.title, {
        title: item.title,
        posterPath: item.posterPath,
        backdropPath: item.backdropPath,
        overview: item.overview,
        id: item.id,
        filepath: item.filepath,
        filename: item.filename,
        year: null,
        mediaType: 'series_episode',
        sourceId: item.sourceId,
        runtime: null,
        tmdbId: null,
        addedAt: item.addedAt,
        updatedAt: item.updatedAt,
      })
    }
  }
  return [...seen.values()]
}

export default function SearchScreen() {
  const navigation = useNavigation<Nav>()
  const inputRef = useRef<TextInput>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [query, setQuery] = useState('')
  const [movieResults, setMovieResults] = useState<MediaItem[]>([])
  const [seriesResults, setSeriesResults] = useState<DeduplicatedShow[]>([])
  const [inputFocused, setInputFocused] = useState(false)
  const [searched, setSearched] = useState(false)

  // Auto-focus input when screen comes into focus
  useFocusEffect(useCallback(() => {
    const t = setTimeout(() => inputRef.current?.focus(), 150)
    return () => clearTimeout(t)
  }, []))

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => false)
    return () => sub.remove()
  }, [])

  const runSearch = useCallback((text: string) => {
    if (text.trim().length < 2) {
      setMovieResults([])
      setSeriesResults([])
      setSearched(false)
      return
    }
    try {
      const results = mediaRepository.search(text.trim(), 200)
      setMovieResults(results.filter(r => r.mediaType === 'movie'))
      setSeriesResults(deduplicateSeries(results))
      setSearched(true)
    } catch {
      setSearched(true)
    }
  }, [])

  const handleChange = useCallback((text: string) => {
    setQuery(text)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => runSearch(text), 300)
  }, [runSearch])

  const handleMoviePress = useCallback((item: MediaItem | DeduplicatedShow) => {
    navigation.navigate('MovieDetail', {mediaId: item.id})
  }, [navigation])

  const handleSeriesPress = useCallback((item: MediaItem | DeduplicatedShow) => {
    navigation.navigate('SeriesDetail', {seriesTitle: item.title})
  }, [navigation])

  const hasResults = movieResults.length > 0 || seriesResults.length > 0
  const noResults = searched && query.trim().length >= 2 && !hasResults

  return (
    <View style={styles.root}>
      {/* Search input */}
      <View style={styles.inputRow}>
        <Text style={styles.icon}>⌕</Text>
        <TextInput
          ref={inputRef}
          style={[styles.input, inputFocused && styles.inputFocused]}
          value={query}
          onChangeText={handleChange}
          placeholder="Search movies and series…"
          placeholderTextColor={Colors.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          onFocus={() => setInputFocused(true)}
          onBlur={() => setInputFocused(false)}
        />
        {query.length > 0 && (
          <Text style={styles.clearHint} onPress={() => { handleChange(''); inputRef.current?.focus() }}>
            Clear
          </Text>
        )}
      </View>

      <ScrollView
        style={styles.results}
        contentContainerStyle={styles.resultsContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled">

        {!searched && query.length < 2 && (
          <View style={styles.hint}>
            <Text style={styles.hintTitle}>Search your library</Text>
            <Text style={styles.hintBody}>Type at least 2 characters to find movies and series.</Text>
          </View>
        )}

        {noResults && (
          <View style={styles.hint}>
            <Text style={styles.hintTitle}>No results for "{query}"</Text>
            <Text style={styles.hintBody}>Try a different title or check your library scan.</Text>
          </View>
        )}

        {movieResults.length > 0 && (
          <MediaRow
            title={`Movies (${movieResults.length})`}
            items={movieResults}
            cardWidth={Layout.cardWidthMovie}
            cardHeight={Layout.cardHeightMovie}
            onItemPress={handleMoviePress}
            firstCardFocus={!inputFocused}
          />
        )}

        {seriesResults.length > 0 && (
          <MediaRow
            title={`Series (${seriesResults.length})`}
            items={seriesResults as unknown as MediaItem[]}
            cardWidth={Layout.cardWidthMovie}
            cardHeight={Layout.cardHeightMovie}
            onItemPress={handleSeriesPress}
            firstCardFocus={!inputFocused && movieResults.length === 0}
          />
        )}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: Colors.primaryBg},
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Layout.marginHorizontal,
    paddingTop: Layout.marginVertical,
    paddingBottom: 24,
    gap: 12,
  },
  icon: {color: Colors.textMuted, fontSize: 28},
  input: {
    flex: 1,
    backgroundColor: Colors.cardBg,
    color: Colors.textPrimary,
    fontSize: FontSize.sectionTitle,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  inputFocused: {borderColor: Colors.focusBorder},
  clearHint: {color: Colors.textMuted, fontSize: FontSize.body, paddingHorizontal: 8},
  results: {flex: 1},
  resultsContent: {
    paddingLeft: Layout.marginHorizontal,
    paddingBottom: 48,
  },
  hint: {paddingTop: 32, maxWidth: 480},
  hintTitle: {color: Colors.textPrimary, fontSize: FontSize.sectionTitle, fontWeight: '700', marginBottom: 8},
  hintBody: {color: Colors.textSecondary, fontSize: FontSize.body},
})
