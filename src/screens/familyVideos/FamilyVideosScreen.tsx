import React, {useCallback, useEffect, useRef, useState} from 'react'
import {Animated, BackHandler, FlatList, Pressable, StyleSheet, Text, View} from 'react-native'
import {useFocusEffect, useNavigation} from '@react-navigation/native'
import type {StackNavigationProp} from '@react-navigation/stack'
import FastImage from 'react-native-fast-image'
import type {RootStackParamList} from '@/types/navigation'
import {mediaRepository} from '@/db/repositories/mediaRepository'
import {Colors} from '@/constants/colors'
import {FontSize} from '@/constants/typography'
import {Layout} from '@/constants/layout'

type Nav = StackNavigationProp<RootStackParamList>

interface FolderEntry {
  folderPath: string
  folderName: string
  itemCount: number
  thumbnail: string | null
}

const NUM_COLS = 5

function FolderCard({folder, onPress, hasTVPreferredFocus}: {
  folder: FolderEntry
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

  return (
    <Pressable onPress={onPress} onFocus={handleFocus} onBlur={handleBlur}
      isTVSelectable focusable hasTVPreferredFocus={hasTVPreferredFocus}>
      <Animated.View style={[styles.card, {borderColor, transform: [{scale: scaleAnim}]}]}>
        {folder.thumbnail ? (
          <FastImage
            style={styles.cardThumb}
            source={{uri: folder.thumbnail, priority: FastImage.priority.normal}}
            resizeMode={FastImage.resizeMode.cover}
          />
        ) : (
          <View style={styles.cardPlaceholder}>
            <Text style={styles.cardPlaceholderIcon}>📁</Text>
          </View>
        )}
        <View style={styles.cardInfo}>
          <Text style={styles.cardName} numberOfLines={2}>{folder.folderName}</Text>
          <Text style={styles.cardCount}>{folder.itemCount} video{folder.itemCount !== 1 ? 's' : ''}</Text>
        </View>
      </Animated.View>
    </Pressable>
  )
}

export default function FamilyVideosScreen() {
  const navigation = useNavigation<Nav>()
  const [folders, setFolders] = useState<FolderEntry[]>([])

  const load = useCallback(() => {
    try { setFolders(mediaRepository.getFamilyFolders()) } catch {}
  }, [])

  useFocusEffect(load)

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => false)
    return () => sub.remove()
  }, [])

  const handlePress = useCallback((folder: FolderEntry) => {
    navigation.navigate('FamilyFolder', {
      folderPath: folder.folderPath,
      folderName: folder.folderName,
    })
  }, [navigation])

  const renderItem = useCallback(({item, index}: {item: FolderEntry; index: number}) => (
    <View style={styles.cell}>
      <FolderCard
        folder={item}
        onPress={() => handlePress(item)}
        hasTVPreferredFocus={index === 0}
      />
    </View>
  ), [handlePress])

  const totalVideos = folders.reduce((s, f) => s + f.itemCount, 0)

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <Text style={styles.title}>Family Videos</Text>
        {folders.length > 0 && (
          <Text style={styles.count}>{folders.length} folders · {totalVideos} videos</Text>
        )}
      </View>

      {folders.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>No family videos yet — scan your library from Settings.</Text>
        </View>
      ) : (
        <FlatList
          data={folders}
          keyExtractor={item => item.folderPath}
          renderItem={renderItem}
          numColumns={NUM_COLS}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.grid}
          showsVerticalScrollIndicator={false}
          removeClippedSubviews
          maxToRenderPerBatch={20}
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
  card: {
    width: Layout.cardWidthFamily,
    height: Layout.cardHeightFamily,
    backgroundColor: Colors.cardBg,
    borderRadius: Layout.borderRadiusCard,
    borderWidth: Layout.focusBorderWidth,
    overflow: 'hidden',
  },
  cardThumb: {width: '100%', height: 120},
  cardPlaceholder: {
    width: '100%', height: 120,
    backgroundColor: Colors.secondaryBg,
    justifyContent: 'center', alignItems: 'center',
  },
  cardPlaceholderIcon: {fontSize: 36},
  cardInfo: {padding: 12},
  cardName: {color: Colors.textPrimary, fontSize: FontSize.body, fontWeight: '600', marginBottom: 4},
  cardCount: {color: Colors.textMuted, fontSize: FontSize.small},
})
