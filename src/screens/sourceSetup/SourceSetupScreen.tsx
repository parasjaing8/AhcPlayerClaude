import React from 'react'
import {View, Text, StyleSheet} from 'react-native'
import {Colors} from '@/constants/colors'
import {FontSize} from '@/constants/typography'

export default function SourceSetupScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Welcome to AHC Player</Text>
      <Text style={styles.subtitle}>Where is your media?</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.primaryBg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 64,
  },
  heading: {
    color: Colors.textPrimary,
    fontSize: FontSize.headingLarge,
    marginBottom: 16,
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: FontSize.sectionTitle,
  },
})
