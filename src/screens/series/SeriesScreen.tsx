import React, {useCallback, useEffect, useState} from 'react'
import {BackHandler, FlatList, StyleSheet, Text, View} from 'react-native'
import {useFocusEffect, useNavigation} from '@react-navigation/native'
import type {StackNavigationProp} from '@react-navigation/stack'
import FastImage from 'react-native-fast-image'
import type {RootStackParamList} from '@/types/navigation'
import {seriesRepository, type SeriesStub} from '@/db/repositories/seriesRepository'
import {Colors} from '@/constants/colors'
import {FontSize} from '@/constants/typography'
import {Layout} from '@/constants/layout'
import {MediaCard} from '@/components/common/MediaCard'
import type {MediaItem} from '@/types/media'

type Nav = StackNavigationProp<RootStackParamList>

const NUM_COLS = 8

// Adapt SeriesStub to look like a MediaItem for MediaCard
function stubToFakeItem(s: SeriesStub): MediaItem {
  return {
    id: 0,
    filepath: '',
    filename: '',
    title: s.showTitle,
    year: null,
    mediaType: 'series_episode',
    sourceId: 0,
    runtime: null,
    overview: s.overview,
    posterPath: s.posterPath,
    backdropPath: s.backdropPath,
    tmdbId: null,
    addedAt: '',
    updatedAt: '',
  }
}

export default function SeriesScreen() {
  const navigation = useNavigation<Nav>()
  const [shows, setShows] = useState<SeriesStub[]>([])

  const loadShows = useCallback(() => {
    try { setShows(seriesRepository.getAll()) } catch {}
  }, [])

  useFocusEffect(loadShows)

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => false)
    return () => sub.remove()
  }, [])

  const handlePress = useCallback((stub: SeriesStub) => {
    navigation.navigate('SeriesDetail', {seriesTitle: stub.showTitle})
  }, [navigation])

  const renderItem = useCallback(({item, index}: {item: SeriesStub; index: number}) => (
    <View style={styles.cell}>
      <MediaCard
        item={stubToFakeItem(item)}
        width={Layout.cardWidthMovie}
        height={Layout.cardHeightMovie}
        onPress={() => handlePress(item)}
        hasTVPreferredFocus={index === 0}
      />
    </View>
  ), [handlePress])

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <Text style={styles.title}>Series</Text>
        {shows.length > 0 && <Text style={styles.count}>{shows.length} shows</Text>}
      </View>

      {shows.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>No series yet — scan your library from Settings.</Text>
        </View>
      ) : (
        <FlatList
          data={shows}
          keyExtractor={item => item.showTitle}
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
    gap: 16,
    paddingHorizontal: Layout.marginHorizontal,
    paddingTop: Layout.marginVertical,
    paddingBottom: 20,
  },
  title: {color: Colors.textPrimary, fontSize: FontSize.headingMedium, fontWeight: '700'},
  count: {color: Colors.textMuted, fontSize: FontSize.body, alignSelf: 'flex-end', marginBottom: 4},
  grid: {paddingHorizontal: Layout.marginHorizontal, paddingBottom: 48},
  row: {gap: Layout.cardGap, marginBottom: Layout.cardGap},
  cell: {},
  empty: {flex: 1, justifyContent: 'center', paddingHorizontal: Layout.marginHorizontal},
  emptyText: {color: Colors.textMuted, fontSize: FontSize.body},
})
