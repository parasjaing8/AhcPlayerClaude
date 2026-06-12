import React, {useCallback, useEffect, useRef, useState} from 'react'
import {BackHandler, FlatList, StyleSheet, Text, View} from 'react-native'
import {useFocusEffect, useNavigation} from '@react-navigation/native'
import type {StackNavigationProp} from '@react-navigation/stack'
import type {RootStackParamList} from '@/types/navigation'
import type {MediaItem} from '@/types/media'
import {mediaRepository} from '@/db/repositories/mediaRepository'
import {Colors} from '@/constants/colors'
import {FontSize} from '@/constants/typography'
import {Layout} from '@/constants/layout'
import {MediaCard} from '@/components/common/MediaCard'
import {TVButton} from '@/components/common/TVButton'

type Nav = StackNavigationProp<RootStackParamList>
type SortKey = 'title' | 'year' | 'added'

const NUM_COLS = 8
const CARD_W = Layout.cardWidthMovie
const CARD_H = Layout.cardHeightMovie

const SORTS: {key: SortKey; label: string}[] = [
  {key: 'title', label: 'A – Z'},
  {key: 'year', label: 'Year'},
  {key: 'added', label: 'Recently Added'},
]

export default function MoviesScreen() {
  const navigation = useNavigation<Nav>()
  const [movies, setMovies] = useState<MediaItem[]>([])
  const [sort, setSort] = useState<SortKey>('title')
  const firstCardRef = useRef(false)

  const loadMovies = useCallback(() => {
    try {
      setMovies(mediaRepository.getByTypeSorted('movie', sort))
    } catch {
      // DB not ready yet
    }
  }, [sort])

  useFocusEffect(loadMovies)

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => false)
    return () => sub.remove()
  }, [])

  const handlePress = useCallback((item: MediaItem) => {
    navigation.navigate('MovieDetail', {mediaId: item.id})
  }, [navigation])

  const renderItem = useCallback(({item, index}: {item: MediaItem; index: number}) => (
    <View style={styles.cell}>
      <MediaCard
        item={item}
        width={CARD_W}
        height={CARD_H}
        onPress={() => handlePress(item)}
        hasTVPreferredFocus={index === 0 && !firstCardRef.current}
      />
    </View>
  ), [handlePress])

  const keyExtractor = useCallback((item: MediaItem) => String(item.id), [])

  return (
    <View style={styles.root}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Movies</Text>
        {movies.length > 0 && <Text style={styles.count}>{movies.length}</Text>}
        <View style={styles.sortBar}>
          {SORTS.map(s => (
            <TVButton
              key={s.key}
              label={s.label}
              onPress={() => setSort(s.key)}
              variant={sort === s.key ? 'primary' : 'ghost'}
              style={styles.sortBtn}
            />
          ))}
        </View>
      </View>

      {movies.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>No movies yet — scan your library from Settings.</Text>
        </View>
      ) : (
        <FlatList
          data={movies}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          numColumns={NUM_COLS}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.grid}
          showsVerticalScrollIndicator={false}
          removeClippedSubviews
          maxToRenderPerBatch={24}
          windowSize={5}
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: Colors.primaryBg},
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Layout.marginHorizontal,
    paddingTop: Layout.marginVertical,
    paddingBottom: 20,
    gap: 16,
  },
  title: {color: Colors.textPrimary, fontSize: FontSize.headingMedium, fontWeight: '700'},
  count: {
    color: Colors.textMuted,
    fontSize: FontSize.body,
    alignSelf: 'flex-end',
    marginBottom: 4,
    flex: 1,
  },
  sortBar: {flexDirection: 'row', gap: 8},
  sortBtn: {paddingHorizontal: 16, paddingVertical: 8, minHeight: 36},
  grid: {
    paddingHorizontal: Layout.marginHorizontal,
    paddingBottom: 48,
  },
  row: {gap: Layout.cardGap, marginBottom: Layout.cardGap},
  cell: {},
  empty: {flex: 1, justifyContent: 'center', paddingHorizontal: Layout.marginHorizontal},
  emptyText: {color: Colors.textMuted, fontSize: FontSize.body},
})
