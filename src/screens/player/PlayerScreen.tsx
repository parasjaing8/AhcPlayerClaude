import React from 'react'
import {View, Text, StyleSheet} from 'react-native'
import {Colors} from '@/constants/colors'

export default function PlayerScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>Player</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.black,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    color: Colors.textMuted,
    fontSize: 16,
  },
})
