import React, {useCallback, useEffect, useState} from 'react'
import {BackHandler, FlatList, StyleSheet, Text, View} from 'react-native'
import {useFocusEffect, useNavigation} from '@react-navigation/native'
import type {StackNavigationProp} from '@react-navigation/stack'
import type {RootStackParamList} from '@/types/navigation'
import type {MediaWithProgress} from '@/types/media'
import {mediaRepository} from '@/db/repositories/mediaRepository'
import {Colors} from '@/constants/colors'
import {FontSize} from '@/constants/typography'
import {Layout} from '@/constants/layout'
import {MediaCard} from '@/components/common/MediaCard'

type Nav = StackNavigationProp<RootStackParamList>
const NUM_COLS = 8

export default function HistoryScreen() {
  const navigation = useNavigation<Nav>()
  const [items, setItems] = useState<MediaWithProgress[]>([])

  const load = useCallback(() => {
    try { setItems(mediaRepository.getHistoryWithMedia(200)) } catch {}
  }, [])

  useFocusEffect(load)

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => false)
    return () => sub.remove()
  }, [])

  const handlePress = useCallback((item: MediaWithProgress) => {
    if (item.mediaType === 'movie') {
      navigation.navigate('MovieDetail', {mediaId: item.id})
    } else if (item.mediaType === 'series_episode') {
      navigation.navigate('SeriesDetail', {seriesTitle: item.title})
    } else {
      navigation.navigate('Player', {
        mediaId: item.id,
        filepath: item.filepath,
        title: item.title,
        startPositionMs: item.positionMs ?? 0,
      })
    }
  }, [navigation])

  const renderItem = useCallback(({item, index}: {item: MediaWithProgress; index: number}) => (
    <View style={styles.cell}>
      <MediaCard
        item={item}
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
        <Text style={styles.title}>History</Text>
        {items.length > 0 && <Text style={styles.count}>{items.length} items</Text>}
      </View>

      {items.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>Nothing watched yet.</Text>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={item => String(item.id)}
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
