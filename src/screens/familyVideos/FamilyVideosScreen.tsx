import React from 'react'
import {View, Text, StyleSheet} from 'react-native'
import {Colors} from '@/constants/colors'
import {FontSize} from '@/constants/typography'

export default function FamilyVideosScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>FamilyVideos</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: Colors.primaryBg, alignItems: 'center', justifyContent: 'center'},
  title: {color: Colors.textPrimary, fontSize: FontSize.sectionTitle},
})
