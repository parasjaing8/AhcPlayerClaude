import React, {useRef} from 'react'
import {ScrollView, StyleSheet, Text, View} from 'react-native'
import {Colors} from '@/constants/colors'
import {Layout} from '@/constants/layout'
import {FontSize} from '@/constants/typography'
import {MediaCard} from './MediaCard'
import type {MediaItem, MediaWithProgress} from '@/types/media'

interface MediaRowProps {
  title: string
  items: (MediaItem | MediaWithProgress)[]
  cardWidth: number
  cardHeight: number
  onItemPress: (item: MediaItem | MediaWithProgress) => void
  onItemFocus?: (item: MediaItem | MediaWithProgress) => void
  firstCardFocus?: boolean
  emptyText?: string
}

export function MediaRow({title, items, cardWidth, cardHeight, onItemPress, onItemFocus, firstCardFocus, emptyText}: MediaRowProps) {
  const scrollRef = useRef<ScrollView>(null)
  const cardPositions = useRef<number[]>([])

  const handleCardFocus = (index: number) => {
    const x = cardPositions.current[index] ?? 0
    scrollRef.current?.scrollTo({x: Math.max(0, x - 32), animated: true})
    onItemFocus?.(items[index])
  }

  if (items.length === 0 && emptyText) {
    return (
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <Text style={styles.emptyText}>{emptyText}</Text>
      </View>
    )
  }

  if (items.length === 0) return null

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        scrollEnabled
        contentContainerStyle={styles.row}>
        {items.map((item, index) => (
          <View
            key={item.id}
            onLayout={e => { cardPositions.current[index] = e.nativeEvent.layout.x }}>
            <MediaCard
              item={item}
              width={cardWidth}
              height={cardHeight}
              onPress={() => onItemPress(item)}
              onFocus={() => handleCardFocus(index)}
              hasTVPreferredFocus={firstCardFocus && index === 0}
            />
          </View>
        ))}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  section: {marginBottom: 40},
  sectionTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.sectionTitle,
    fontWeight: '700',
    marginBottom: 16,
  },
  row: {gap: Layout.cardGap, paddingRight: Layout.marginHorizontal},
  emptyText: {color: Colors.textMuted, fontSize: FontSize.body},
})
